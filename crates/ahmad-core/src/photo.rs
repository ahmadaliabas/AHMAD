//! The owner's photo, built into the program.
//!
//! It is shown in four places: the icon of the emulation window's title bar
//! (`ahmad-hle` `modules::icon`), the launcher's activation window
//! (`apps/ahmad` `license::window`), the shader preload window
//! (`apps/ahmad` `preload_ui`) and the F1 menu (`ahmad-hle` `settings::look`).
//!
//! * [`ICON_PNG`]: a 256 x 256 PNG; Windows' imaging component scales it to the
//!   title bar's icon sizes.
//! * [`BGRA`]: the same picture as [`SIZE`] x [`SIZE`] pixels, cut to a circle,
//!   top-down, 8 bits per channel in the order blue, green, red, alpha, with the
//!   colours already multiplied by the alpha (what `AlphaBlend` wants). Drawn by
//!   `ahmad_hle::photo::draw`.
//!
//! To change the picture, replace the two files in `crates/ahmad-core/assets/`
//! (keep the names and sizes).

/// The picture as a 256 x 256 PNG.
pub const ICON_PNG: &[u8] = include_bytes!("../assets/photo-256.png");

/// The edge, in pixels, of the square picture in [`BGRA`].
pub const SIZE: i32 = 128;

/// The picture, cut to a circle, as premultiplied BGRA (`SIZE * SIZE * 4` bytes).
pub const BGRA: &[u8] = include_bytes!("../assets/photo-128.bgra");

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn the_pixels_are_as_many_as_the_size_says() {
        assert_eq!(BGRA.len(), (SIZE * SIZE * 4) as usize);
    }

    #[test]
    fn the_icon_is_a_png() {
        assert_eq!(&ICON_PNG[..8], b"\x89PNG\r\n\x1a\n");
    }

    #[test]
    fn the_corner_is_clear_and_the_middle_is_solid() {
        let at = |x: i32, y: i32| &BGRA[((y * SIZE + x) * 4) as usize..][..4];
        assert_eq!(at(0, 0)[3], 0);
        assert_eq!(at(SIZE / 2, SIZE / 2)[3], 255);
    }
}
