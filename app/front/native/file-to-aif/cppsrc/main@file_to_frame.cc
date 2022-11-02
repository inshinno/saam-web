#include "imageArray.hpp"
#include "saam.hpp"

#include <functional>

using namespace Saam;

namespace {

struct RuntimeConfig {
    int density;
    int coefficient = 603;
};

void fit(Array<byte>& dest, size_t width, size_t height)
{
    float scale[2] = {};

    if (width * 2.f < dest.sizeOf(1)) {
        scale[1] = dest.sizeOf(1) / 2.f / width;
    }
    if (height * 4.f < dest.sizeOf(0)) {
        scale[0] = dest.sizeOf(0) / 4.f / height;
    }

    if (scale[0] || scale[1]) {
        if (scale[1] > scale[0])
            scale[0] = scale[1];

        dest = dest.resample(
            size_t(dest.sizeOf(0) / scale[0] + .5f),
            size_t(dest.sizeOf(1) / scale[0] + .5f), 4);
    }
}

Array<byte> currentFrame;

void show(const int width, const int height, const char* path, bool monochrome,
    RuntimeConfig& conf, TextFramebuffer& buffer, PicLoader& imread)
{
    imread.loadPic(path);
    imread.getPixels(currentFrame);
    fit(currentFrame, width, height);

    buffer.ready(monochrome, currentFrame.sizeOf(1) / 2, currentFrame.sizeOf(0) / 4);

    if (monochrome) {
        projectImgMono(buffer, (ColorRgba*)currentFrame.cptr(),
            currentFrame.sizeOf(1), currentFrame.sizeOf(0),
            conf.density, conf.coefficient);
    } else {
        projectImg(buffer, (ColorRgba*)currentFrame.cptr(),
            currentFrame.sizeOf(1), currentFrame.sizeOf(0),
            conf.density);
    }
}

}

void file_to_frame(
    const int width, const int height, const char* path,
    const bool monochrome, BufferCallback callback,
    const int density = -1)
{
    RuntimeConfig conf;
    TextFramebuffer buffer;
    PicLoader imread;

    if (density != -1) {
        conf.density = density;
    } else if (monochrome) {
        conf.density = 25;
    } else {
        conf.density = 32;
    }

    show(width, height, path, monochrome, conf, buffer, imread);
    buffer.flush(callback);
}
