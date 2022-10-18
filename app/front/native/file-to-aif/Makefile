CXX=g++
SAAM_REQUIRED_CPPFILES=cppsrc/fb_impl@aif.cc cppsrc/ld_impl@sdlimage.cc cppsrc/main@file_to_frame.cc cppsrc/saam_graphic.cc cppsrc/saam_search.cc
SAAM_REQUIRED_FILES=$(SAAM_REQUIRED_CPPFILES) cppsrc/Array.hpp cppsrc/imageArray.hpp cppsrc/saam.hpp cppsrc/saam_data.hpp cppsrc/saam_graphic.hpp

node-module : $(SAAM_REQUIRED_FILES) cppsrc/wrapper@node.cc
	CXX=$(CXX) node-gyp configure build

stdout-tool : $(SAAM_REQUIRED_FILES) cppsrc/wrapper@stdout.cc
	mkdir -p ./build/stdout-tool; cd ./build/stdout-tool; $(CXX) -O3 -Wall $(patsubst %, ../../%, $(SAAM_REQUIRED_FILES)) ../../cppsrc/wrapper@stdout.cc `sdl2-config --cflags --libs` -lSDL2_image; mv a.out saam
