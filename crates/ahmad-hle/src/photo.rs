//! Draws the owner's photo (`ahmad_core::photo`) into a GDI device context.
//!
//! The picture is a circle on a clear background, so it is blended by its alpha
//! over whatever the window has already painted. Used by the launcher's
//! activation window, the shader preload window and the F1 menu.

use windows_sys::Win32::Graphics::Gdi::{
    AC_SRC_ALPHA, AC_SRC_OVER, AlphaBlend, BI_RGB, BITMAPINFO, BLENDFUNCTION, CreateCompatibleDC, CreateDIBSection,
    DIB_RGB_COLORS, DeleteDC, DeleteObject, HDC, SelectObject,
};

/// Draws the photo with its top-left corner at (`x`, `y`) of `dc`, scaled to
/// `size` x `size` pixels. Does nothing if GDI cannot make the pieces.
///
/// # Safety
/// `dc` is a valid device context to draw into.
pub unsafe fn draw(dc: HDC, x: i32, y: i32, size: i32) {
    use ahmad_core::photo::{BGRA, SIZE};
    if size <= 0 || dc.is_null() {
        return;
    }
    // SAFETY: GDI calls with a header filled in here. `bits` is written by the system and
    // holds `SIZE * SIZE * 4` bytes, as many as are copied; every object made is released.
    unsafe {
        let mut info: BITMAPINFO = std::mem::zeroed();
        info.bmiHeader.biSize = std::mem::size_of_val(&info.bmiHeader) as u32;
        info.bmiHeader.biWidth = SIZE;
        info.bmiHeader.biHeight = -SIZE; // top-down
        info.bmiHeader.biPlanes = 1;
        info.bmiHeader.biBitCount = 32;
        info.bmiHeader.biCompression = BI_RGB;
        let mut bits = std::ptr::null_mut();
        let bitmap = CreateDIBSection(dc, &info, DIB_RGB_COLORS, &mut bits, std::ptr::null_mut(), 0);
        if bitmap.is_null() || bits.is_null() {
            return;
        }
        std::ptr::copy_nonoverlapping(BGRA.as_ptr(), bits.cast::<u8>(), BGRA.len());
        let memory = CreateCompatibleDC(dc);
        if !memory.is_null() {
            let old = SelectObject(memory, bitmap);
            let blend = BLENDFUNCTION {
                BlendOp: AC_SRC_OVER as u8,
                BlendFlags: 0,
                SourceConstantAlpha: 255,
                AlphaFormat: AC_SRC_ALPHA as u8,
            };
            AlphaBlend(dc, x, y, size, size, memory, 0, 0, SIZE, SIZE, blend);
            SelectObject(memory, old);
            DeleteDC(memory);
        }
        DeleteObject(bitmap);
    }
}
