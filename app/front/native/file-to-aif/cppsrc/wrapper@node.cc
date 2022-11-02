#include <functional>
#include <iostream>
#include <node.h>

void file_to_frame(
    const int width, const int height, const char* path, const bool monochrome,
    std::function<void(size_t byte_length, int32_t signed_size, void* data)> callback,
    const int density = -1);

namespace {

void FileToFrame(const v8::FunctionCallbackInfo<v8::Value>& args)
{
    v8::Isolate* isolate = args.GetIsolate();

    // Check the number of arguments passed.
    if (args.Length() < 4) {
        // Throw an Error that is passed back to JavaScript
        isolate->ThrowException(v8::Exception::TypeError(
            v8::String::NewFromUtf8(isolate,
                "Wrong number of arguments")
                .ToLocalChecked()));
        return;
    }

    // Check the argument types
    if (!args[0]->IsNumber() || !args[1]->IsNumber() || !args[2]->IsString() || !args[3]->IsBoolean()) {
        isolate->ThrowException(v8::Exception::TypeError(
            v8::String::NewFromUtf8(isolate,
                "Wrong arguments")
                .ToLocalChecked()));
        return;
    }

    int width = (int)args[0].As<v8::Number>()->Value();
    int height = (int)args[1].As<v8::Number>()->Value();
    v8::String::Utf8Value path_v8(isolate, args[2]);
    bool monochrome = (bool)args[3].As<v8::Boolean>()->Value();

    file_to_frame(width, height, *path_v8, monochrome,
        [&](size_t byte_length, int32_t signed_size, void* data) {
            std::shared_ptr<v8::BackingStore> bs = v8::ArrayBuffer::NewBackingStore(isolate, byte_length + 4);
            v8::Local<v8::ArrayBuffer> return_buffer = v8::ArrayBuffer::New(isolate, bs);

            ((int32_t*)bs->Data())[0] = signed_size;
            memcpy(((int32_t*)bs->Data()) + 1, data, byte_length);
            args.GetReturnValue().Set(return_buffer);
        });
}

void Init(v8::Local<v8::Object> exports, v8::Local<v8::Object> module)
{
    NODE_SET_METHOD(module, "exports", FileToFrame);
}

NODE_MODULE(NODE_GYP_MODULE_NAME, (void (*) (void))Init)

}