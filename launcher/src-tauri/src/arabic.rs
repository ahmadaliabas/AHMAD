//! Arabic translation support.
//!
//! The Arabic mod rewrites the text inside the game's executable, so its hash
//! is no longer the retail one the core keys its tables on, although the code
//! layout is unchanged. When the mod is installed (it leaves
//! `arabic-mod-backup/state.json` with `"core": true` in the game folder),
//! AHMAD runs a copy of its core keyed on the translated executable instead.
//! The copy is remade only when the game executable or the core change.

use anyhow::{Context, Result, bail, ensure};
use std::{
    fs,
    io::Read,
    path::{Path, PathBuf},
    time::UNIX_EPOCH,
};

use crate::config::GAME_EXE;

/// BLAKE3 of the retail 1.0.2.1 executable, as the core stores it.
const RETAIL: &str = "b99f876b74d4a77f03af5f878223b27bd647b5c35a79d5decd9f716504239e93";
/// The core also keys some hooks on this prefix of it.
const RETAIL_PREFIX: usize = 16;
const COPY: &str = "ahmad-ar-core.exe";
const STAMP: &str = "ahmad-ar-core.stamp";

/// The core to run: `core`, or its Arabic copy when the game is translated.
pub(crate) fn core_for(game_dir: &Path, core: &Path) -> PathBuf {
    match arabic_core(game_dir, core) {
        Ok(Some(copy)) => copy,
        Ok(None) => core.to_owned(),
        Err(error) => {
            eprintln!("Arabic core not prepared, running the plain core: {error:#}");
            core.to_owned()
        }
    }
}

fn translated(game_dir: &Path) -> bool {
    fs::read_to_string(game_dir.join("arabic-mod-backup").join("state.json"))
        .map(|text| text.split_whitespace().collect::<String>().contains("\"core\":true"))
        .unwrap_or(false)
}

fn fingerprint(path: &Path) -> Result<String> {
    let meta = fs::metadata(path).with_context(|| format!("Reading {}", path.display()))?;
    let modified = meta.modified()?.duration_since(UNIX_EPOCH).unwrap_or_default().as_millis();
    Ok(format!("{}:{modified}", meta.len()))
}

fn hash_file(path: &Path) -> Result<String> {
    let mut file = fs::File::open(path).with_context(|| format!("Opening {}", path.display()))?;
    let mut hasher = blake3::Hasher::new();
    let mut buffer = vec![0u8; 1 << 20];
    loop {
        let n = file.read(&mut buffer)?;
        if n == 0 {
            break;
        }
        hasher.update(&buffer[..n]);
    }
    Ok(hasher.finalize().to_hex().to_string())
}

fn replace_all(bytes: &mut [u8], from: &[u8], to: &[u8]) -> usize {
    debug_assert_eq!(from.len(), to.len());
    let mut count = 0;
    let mut i = 0;
    while i + from.len() <= bytes.len() {
        if &bytes[i..i + from.len()] == from {
            bytes[i..i + from.len()].copy_from_slice(to);
            count += 1;
            i += from.len();
        } else {
            i += 1;
        }
    }
    count
}

fn arabic_core(game_dir: &Path, core: &Path) -> Result<Option<PathBuf>> {
    if !translated(game_dir) {
        return Ok(None);
    }
    let exe = game_dir.join(GAME_EXE);
    let dir = core.parent().context("The core has no folder")?;
    let copy = dir.join(COPY);
    let stamp_path = dir.join(STAMP);
    let inputs = format!("{}|{}", fingerprint(&exe)?, fingerprint(core)?);
    if copy.is_file()
        && let Ok(stamp) = fs::read_to_string(&stamp_path)
        && let Some((seen, hash)) = stamp.trim().rsplit_once('|')
    {
        if seen == inputs {
            return Ok((hash != RETAIL).then_some(copy));
        }
    }
    let hash = hash_file(&exe)?;
    if hash == RETAIL {
        let _ = fs::write(&stamp_path, format!("{inputs}|{hash}"));
        return Ok(None);
    }
    let mut bytes = fs::read(core).with_context(|| format!("Reading {}", core.display()))?;
    let full = replace_all(&mut bytes, RETAIL.as_bytes(), hash.as_bytes());
    if full == 0 {
        bail!("this core does not key on the retail game executable");
    }
    replace_all(&mut bytes, &RETAIL.as_bytes()[..RETAIL_PREFIX], &hash.as_bytes()[..RETAIL_PREFIX]);
    ensure!(
        !bytes.windows(RETAIL_PREFIX).any(|w| w == &RETAIL.as_bytes()[..RETAIL_PREFIX]),
        "a piece of the retail key is still in the copy"
    );
    let temp = dir.join("ahmad-ar-core.tmp");
    fs::write(&temp, &bytes).with_context(|| format!("Writing {}", temp.display()))?;
    fs::rename(&temp, &copy).with_context(|| format!("Replacing {} (is the game still running?)", copy.display()))?;
    fs::write(&stamp_path, format!("{inputs}|{hash}"))?;
    Ok(Some(copy))
}

#[cfg(test)]
mod tests {
    use super::replace_all;

    #[test]
    fn replaces_every_copy() {
        let mut bytes = b"xxabcyyabczz".to_vec();
        assert_eq!(replace_all(&mut bytes, b"abc", b"def"), 2);
        assert_eq!(bytes, b"xxdefyydefzz");
    }
}
