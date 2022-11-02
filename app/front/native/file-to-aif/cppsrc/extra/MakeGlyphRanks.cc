#include <SDL_image.h>
#include <cmath>
#include <cstdint>
#include <cstdio>
#include <cstring>

using byte = uint8_t;

namespace {

unsigned char glyph_coverage = 64;
unsigned char density_baseline = 0;
unsigned char glyph_shapes[127 - 32][4] = {};

char* texture_name;
SDL_Surface* texture = nullptr;

bool getPixel(int x, int y)
{
    return ((byte*)texture->pixels)[4 * (y * texture->w + x)] > 127;
}

void getRanks()
{
    const int charW = texture->w / 16;
    const int charH = texture->h / 16;

    for (char i = 32; i < 127; i++) {
        for (int ia = 0; ia < 4; ia++) {
            const int cellPartPixels = charW * charH / 4;
            const int x0 = ia % 2 * charW / 2 + i % 16 * charW;
            const int y0 = ia / 2 * charH / 2 + i / 16 * charH;
            int ans = 0;

            for (int k = 0; k < cellPartPixels; k++) {
                if (getPixel(x0 + k % (charW / 2), y0 + k / (charW / 2)))
                    ans++;
            }

            glyph_shapes[i - 32][ia] = glyph_coverage * ans / cellPartPixels;

            if (glyph_shapes[i - 32][ia] > density_baseline)
                density_baseline = glyph_shapes[i - 32][ia];
        }

        fprintf(stderr, "| %c | %2d %2d %2d %2d ", i,
            glyph_shapes[i - 32][0], glyph_shapes[i - 32][1],
            glyph_shapes[i - 32][2], glyph_shapes[i - 32][3]);

        if ((i + 1) % 4 == 0) {
            fprintf(stderr, "|\n");
        }
    }

    fprintf(stderr, "| █ | %2d %2d %2d %2d |\n",
        glyph_coverage, glyph_coverage, glyph_coverage, glyph_coverage);
}

struct GlyphList {
    byte count;
    char* glyphs = nullptr;

    GlyphList();
    GlyphList(GlyphList& src, byte begin, byte end);
    ~GlyphList();

    int variance(byte dim);
    int pivot();
    void sort(byte dim, int l, int r);
};

byte currentNodeId = 0;

struct GlyphKdNode {
    GlyphKdNode *left = nullptr, *right = nullptr;
    byte id;
    char glyph;
    byte splitdim = 0;

    GlyphKdNode(GlyphList& glyphs);
    ~GlyphKdNode()
    {
        if (left != nullptr)
            delete left;
        if (right != nullptr)
            delete right;
    }
};

GlyphList::GlyphList()
    : count(127 - 32)
{
    glyphs = new char[127 - 32];
    for (int i = 0; i < 127 - 32; i++)
        glyphs[i] = i + 32;
}

GlyphList::GlyphList(GlyphList& src, byte begin, byte end)
    : count(end - begin)
{
    glyphs = new char[end - begin];
    memcpy(glyphs, src.glyphs + begin, end - begin);
}

GlyphList::~GlyphList()
{
    if (glyphs != nullptr)
        delete[] glyphs;
}

int GlyphList::variance(byte dim)
{
    if (count == 0)
        throw;

    int average = 0;
    for (int i = 0; i < count; i++) {
        average += glyph_shapes[(size_t)glyphs[i]][dim];
    }
    average /= count;

    int variance = 0;
    for (int i = 0; i < count; i++) {
        variance += (glyph_shapes[(size_t)glyphs[i]][dim] - average)
            * (glyph_shapes[(size_t)glyphs[i]][dim] - average);
    }
    return variance / count;
}

int GlyphList::pivot()
{
    int maxVariance = variance(0);
    int compareVariance[3] = {
        variance(1), variance(2), variance(3)
    };
    int ans = 0;

    for (int i = 0; i < 3; i++) {
        if (compareVariance[i] > maxVariance) {
            maxVariance = compareVariance[i];
            ans = i + 1;
        }
    }

    return ans;
}

void GlyphList::sort(byte dim, int l, int r)
{
    if (l < r) {
        int i = l, j = r;
        char x = glyphs[l];
        while (i < j) {
            while (i < j && glyph_shapes[glyphs[j] - 32][dim] >= glyph_shapes[x - 32][dim])
                j--;
            if (i < j)
                glyphs[i++] = glyphs[j];

            while (i < j && glyph_shapes[glyphs[i] - 32][dim] < glyph_shapes[x - 32][dim])
                i++;
            if (i < j)
                glyphs[j--] = glyphs[i];
        }
        glyphs[i] = x;
        sort(dim, l, i - 1);
        sort(dim, i + 1, r);
    }
}

GlyphKdNode::GlyphKdNode(GlyphList& glyphs)
    : id(currentNodeId++)
{
    if (glyphs.count == 1) {
        glyph = glyphs.glyphs[0];
    } else {
        glyphs.sort(splitdim = glyphs.pivot(), 0, glyphs.count - 1);
        glyph = glyphs.glyphs[glyphs.count / 2];

        if (glyphs.count / 2 > 0) {
            GlyphList leftGlyphs(glyphs, 0, glyphs.count / 2);
            left = new GlyphKdNode(leftGlyphs);
        }

        if (glyphs.count / 2 + 1 < glyphs.count) {
            GlyphList rightGlyphs(glyphs, glyphs.count / 2 + 1, glyphs.count);
            right = new GlyphKdNode(rightGlyphs);
        }
    }
}

GlyphKdNode* tree;

void printTreeNode(GlyphKdNode* node)
{
    char glyphStr[5] = " ' '";

    switch (node->glyph) {
    case '\'':
        glyphStr[0] = '\'';
        glyphStr[1] = '\\';
        glyphStr[2] = '\'';
        break;
    case '\\':
        glyphStr[0] = '\'';
        glyphStr[1] = '\\';
        glyphStr[2] = '\\';
        break;
    default:
        glyphStr[2] = node->glyph;
        break;
    }

    printf("    { %2d, %2d, %1d, %s, { %2d, %2d, %2d, %2d } },\n",
        node->left == nullptr ? -1 : node->left->id,
        node->right == nullptr ? -1 : node->right->id,
        node->splitdim, glyphStr,
        glyph_shapes[node->glyph - 32][0], glyph_shapes[node->glyph - 32][1],
        glyph_shapes[node->glyph - 32][2], glyph_shapes[node->glyph - 32][3]);

    if (node->left != nullptr)
        printTreeNode(node->left);
    if (node->right != nullptr)
        printTreeNode(node->right);
}

void output()
{
    printf("#pragma once\n");
    printf("\n");
    printf("// Generated by MakeGlyphRanks.cc\n");
    printf("// The texture used is \"%s\".\n", texture_name);
    printf("\n");
    printf("namespace Saam {\n\n");
    printf("struct GlyphKdNode {\n");
    printf("    char leftId, rightId;\n");
    printf("    unsigned char splitdim;\n");
    printf("    char glyph;\n");
    printf("    unsigned char shape[4];\n");
    printf("};\n");
    printf("\n");
    printf("const unsigned char glyph_coverage = %d;\n", glyph_coverage);
    printf("const unsigned char density_baseline = %d;\n", (density_baseline + 5) / 10 * 10);
    printf("const unsigned char cache_bitwidth = %d;\n", int(log2(density_baseline)) + 1);
    printf("\n");
    printf("const GlyphKdNode glyph_shapes[127 - 32] = {\n");

    printTreeNode(tree);

    printf("};\n\n");
    printf("}");
}

}

int main(int argc, char** argv)
{
    if (argc < 2) {
        printf("missing paramater: texture file path\n");
        return 1;
    }

    texture_name = argv[1];
    texture = IMG_Load(texture_name);
    if (!texture) {
        printf("load texture failed: %s\n", IMG_GetError());
        return 2;
    }

    SDL_PixelFormat* format = SDL_AllocFormat(SDL_PIXELFORMAT_RGBA32);
    auto converted_image = SDL_ConvertSurface(texture, format, 0);
    SDL_FreeSurface(texture);
    SDL_FreeFormat(format);
    texture = converted_image;

    getRanks();

    SDL_FreeSurface(texture);

    GlyphList all;
    tree = new GlyphKdNode(all);
    output();
    delete tree;

    return 0;
}