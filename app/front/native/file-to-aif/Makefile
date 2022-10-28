CXX=g++
SAAM_REQUIRED_CPPFILES=cppsrc/fb_impl@aif.cc cppsrc/ld_impl@sdlimage.cc cppsrc/main@file_to_frame.cc cppsrc/saam_graphic.cc cppsrc/saam_search.cc
SAAM_REQUIRED_FILES=$(SAAM_REQUIRED_CPPFILES) cppsrc/Array.hpp cppsrc/imageArray.hpp cppsrc/saam.hpp cppsrc/saam_data.hpp cppsrc/saam_graphic.hpp

all: node-module stdout-tool

node-module: build/Release/fileToAif.node

stdout-tool: build/stdout-tool/saam

build/Release/fileToAif.node : $(SAAM_REQUIRED_FILES) cppsrc/wrapper@node.cc
	CXX=$(CXX) node-gyp rebuild
	find build -type f,l -not -path 'build/Release/fileToAif.node' -not -path 'build/stdout-tool/saam' -delete
	find build -type d -not -path 'build' -not -path 'build/Release' -not -path 'build/stdout-tool' -delete

build/stdout-tool/saam : $(SAAM_REQUIRED_FILES) cppsrc/wrapper@stdout.cc
	mkdir -p ./build/stdout-tool; cd ./build/stdout-tool; $(CXX) -O3 -Wall $(patsubst %, ../../%, $(SAAM_REQUIRED_CPPFILES)) ../../cppsrc/wrapper@stdout.cc `sdl2-config --cflags --libs` -lSDL2_image; mv a.out saam
