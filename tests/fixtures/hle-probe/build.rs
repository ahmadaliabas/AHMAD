fn main() {
    println!("cargo:rustc-link-arg-cdylib=/DELAYLOAD:ahmad-probe-delayed.dll");
    println!("cargo:rustc-link-lib=delayimp");
}
