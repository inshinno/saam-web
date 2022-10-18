#include <iostream>

void file_to_frame(
    const int width, const int height, const char* path, const bool monochrome,
    size_t* byteLengthReceiver, void** dataReceiver);

int main(int argc, char** argv) {
    int width = atoi(argv[0]);
    int height = atoi(argv[1]);
    const char* path = argv[2];
    bool monochrome = argv[3][0] == '1';

    size_t byte_length;
    void* data;

    file_to_frame(width, height, path, monochrome, &byte_length, &data);

    std::cout.write((const char*) data, byte_length);
    std::cout.flush();

    return 0;
}