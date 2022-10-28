#include <functional>
#include <iostream>

void file_to_frame(
    const int width, const int height, const char* path, const bool monochrome,
    std::function<void(size_t byte_length, int32_t signed_size, void* data)> callback);

int main(int argc, char** argv)
{
    int width = atoi(argv[1]);
    int height = atoi(argv[2]);
    const char* path = argv[3];
    bool monochrome = argv[4][0] == '1';

    file_to_frame(width, height, path, monochrome, [&](size_t byte_length, int32_t signed_size, void* data) {
        std::cout.write((const char*)&signed_size, sizeof(int32_t));
        std::cout.write((const char*)data, byte_length);
        std::cout.flush();
    });

    return 0;
}