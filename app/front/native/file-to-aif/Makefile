CXX=g++
SAAM_REQUIRED_CPPFILES=cppsrc/fb_impl@aif.cc cppsrc/ld_impl@sdlimage.cc cppsrc/main@file_to_frame.cc cppsrc/saam_graphic.cc cppsrc/saam_search.cc
SAAM_REQUIRED_FILES=$(SAAM_REQUIRED_CPPFILES) cppsrc/Array.hpp cppsrc/imageArray.hpp cppsrc/saam.hpp cppsrc/saam_data.hpp cppsrc/saam_graphic.hpp

NODE_MODULE_BIN=build/Release/fileToAif.node
STDOUT_TOOL_BIN=build/stdout-tool/saam
RANKS_MAKER_BIN=build/stdout-tool/makeranks

all: node-module stdout-tool

node-module: $(NODE_MODULE_BIN)
stdout-tool: $(STDOUT_TOOL_BIN)
ranks-maker: $(RANKS_MAKER_BIN)

$(NODE_MODULE_BIN) : $(SAAM_REQUIRED_FILES) cppsrc/wrapper@node.cc
	CXX=$(CXX) node-gyp rebuild
	find build -type f,l -not -path '$(NODE_MODULE_BIN)' -not -path '$(STDOUT_TOOL_BIN)' -not -path '$(RANKS_MAKER_BIN)' -delete
	find build -type d -not -path 'build' -not -path 'build/Release' -not -path 'build/stdout-tool' -delete

$(STDOUT_TOOL_BIN) : $(SAAM_REQUIRED_FILES) cppsrc/wrapper@stdout.cc
	mkdir -p ./build/stdout-tool
	cd ./build/stdout-tool; $(CXX) -O3 -Wall $(patsubst %, ../../%, $(SAAM_REQUIRED_CPPFILES)) ../../cppsrc/wrapper@stdout.cc `sdl2-config --cflags --libs` -lSDL2_image; mv a.out saam

$(RANKS_MAKER_BIN) : cppsrc/extra/MakeGlyphRanks.cc
	mkdir -p ./build/stdout-tool
	cd ./build/stdout-tool; $(CXX) -O3 -Wall ../../cppsrc/extra/MakeGlyphRanks.cc -o makeranks `sdl2-config --cflags --libs` -lSDL2_image

clean:
	rm -rf build
