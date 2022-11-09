#include "saam.hpp"
#include<iostream>

using namespace Saam;

namespace {
struct ImplData {
    bool monochrome = 0;
    size_t bufsize = 0;
    intptr_t width = 0;
    intptr_t height = 0;
    byte* buf = nullptr;

    ~ImplData()
    {
        if (buf != nullptr)
            delete[] buf;
    }
};
}

TextFramebuffer::TextFramebuffer() { }

TextFramebuffer::~TextFramebuffer()
{
    if (impl != nullptr) {
        delete (ImplData*)impl;
    }
}

void TextFramebuffer::ready(bool monochrome, const int width, const int height)
{
    const ImplData* buf = (ImplData*)impl;

    if (buf == nullptr
        || monochrome != buf->monochrome
        || width != buf->width
        || height != buf->height) {

        if (impl != nullptr) {
            delete (ImplData*)impl;
        }

        const size_t bufsize = width * height * (monochrome ? 1 : 4);

        impl = new ImplData {
            monochrome, bufsize, width, height, new byte[bufsize]
        };
    }
}

void TextFramebuffer::put(const int x, const int y, const char ch, const ColorRgb fg)
{
    const ImplData* im = (ImplData*)impl;

    if (im->monochrome) {
        im->buf[y * im->width + x] = ch;
    } else {
        ColorRgb* targetBytes = (ColorRgb*)&(im->buf[4 * (y * im->width + x)]);
        *targetBytes = fg;
        ((byte*)targetBytes)[3] = ch;
    }
}

void TextFramebuffer::flush(BufferCallback& callback)
{
    const ImplData* im = (ImplData*)impl;
    callback(im->bufsize, ((int32_t)im->width) * (im->monochrome ? -1 : 1), (void*)im->buf);
}