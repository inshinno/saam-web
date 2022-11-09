#pragma once

#include <cstdint>
#include <cstdlib>
#include <functional>

namespace Saam {

using byte = uint8_t;
using BufferCallback = std::function<
    void(size_t byte_length, int32_t signed_size, void* data)>;

struct Pixel {
    byte v0 = 0, v1 = 0, v2 = 0, v3 = 0;
};

struct ColorRgb : Pixel {
    constexpr byte& r() { return v0; }
    constexpr byte& g() { return v1; }
    constexpr byte& b() { return v2; }
    constexpr const byte& r() const { return v0; }
    constexpr const byte& g() const { return v1; }
    constexpr const byte& b() const { return v2; }
};

struct ColorRgba : ColorRgb {
    constexpr byte& a() { return v3; }
    constexpr const byte& a() const { return v3; }
};

struct ColorHsl : Pixel {
    constexpr byte& h() { return v0; }
    constexpr byte& s() { return v1; }
    constexpr byte& l() { return v2; }
    constexpr const byte& h() const { return v0; }
    constexpr const byte& s() const { return v1; }
    constexpr const byte& l() const { return v2; }
};

class TextFramebuffer {
private:
    void* impl = nullptr;
    TextFramebuffer(const TextFramebuffer&) = delete;

public:
    TextFramebuffer();
    ~TextFramebuffer();

    void ready(bool monochrome = false, const int width = -1, const int height = -1);
    void put(const int x, const int y, const char, const ColorRgb fg);
    void flush(BufferCallback&);
};

char getCharByShape(const char (&parts)[4]);

void projectImg(TextFramebuffer& framebuffer,
    ColorRgba* img, size_t w, size_t h,
    const int density = 50);

void projectImgMono(TextFramebuffer& framebuffer,
    ColorRgba* img, size_t w, size_t h,
    const int density = 50, const int lumaCoefficient = 0);

}