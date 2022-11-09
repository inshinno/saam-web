{
    "targets": [
        {
            "target_name": "fileToAif",
            "sources": [
                "cppsrc/fb_impl@aif.cc",
                "cppsrc/ld_impl@sdlimage.cc",
                "cppsrc/main@file_to_frame.cc",
                "cppsrc/saam_graphic.cc",
                "cppsrc/saam_search.cc",
                "cppsrc/wrapper@node.cc"
            ],
            "cflags_cc": [
                "-Wall", "-O3"
            ],
            "include_dirs": [
                "/usr/include/SDL2"
            ],
            "libraries": [
                "/usr/lib/x86_64-linux-gnu/libSDL2-2.0.so",
                "/usr/lib/x86_64-linux-gnu/libSDL2_image-2.0.so.0"
            ],
        }
    ]
}
