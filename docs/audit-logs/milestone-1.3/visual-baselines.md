# Visual baselines, Milestone 1.3

Rendered by workflow 'Visual baselines (manual)', run 47295230928 (workflow_dispatch on milestone/1.3-design-foundations, commit e9fc52d), in the pinned container mcr.microsoft.com/playwright:v1.65.2-noble@sha256:d25b33f3d4d72b7cdc149823ebe8ced8df5d9cd2ceb543cfc92e1bfac071d2e5.
Artifact visual-baselines (id 15820424363, 15,926,988 bytes) downloaded with gh api after the owner approved network access to GitHub's artifact storage host for this session. No workflow was modified to retrieve the images.

## Intentional changes to existing baselines (14)

- foundation-*: body font is now self-hosted Inter (was the system sans-serif); text colors are semantic tokens (neutral-900/600 instead of slate-900/700); the placeholder note uses the semantic warning surface (amber-50/300/800 equivalent) and the reference radius (rounded-md 8 px instead of 6 px); list indent uses logical padding (ps-6, identical in LTR).
- not-found-*: Next.js default 404; the inherited body font is now Inter.

## New baselines (14)

- studio-light-*, studio-dark-*: full-page Design System Studio, System theme preference with the light or dark color scheme emulated, reduced motion.

## Review

All 28 images were inspected (contact sheets per project): content styled in every engine; no clipping or horizontal overflow; Inter loaded; dark theme applied; Arabic specimen rendered RTL with Noto Sans Arabic; on narrow viewports the studio contrast table wraps (readable). Comparison stays strict (maxDiffPixels 0).

## SHA-256

```
6ed8b185bf00ccf7f963fdf4175e96277ddf2b387046a3e0844368b7566a2380  visual.spec.ts/foundation-desktop-chromium-linux.png
0ca10bb1faacaabf3e5aaf7bdc3493fcc452b47f6a4abf0c2873cba5b9ce7225  visual.spec.ts/foundation-desktop-firefox-linux.png
5310f7ab57ded6d5fd80c560b83b185d0ca780ed6e67e4b5670875c8c8361595  visual.spec.ts/foundation-desktop-webkit-linux.png
bcd669954991f01385afbe008f96dd655ef88b18c492cc854ac82205fe03328c  visual.spec.ts/foundation-mobile-chromium-linux.png
01a6bccd7408e7213bb2658928a40e008133daa02143cedcd61321ef8fe23347  visual.spec.ts/foundation-mobile-webkit-linux.png
597308388541c9c45762c7de7ebe51b44bd3bdee06522c97a5b4f8a7bd83adcc  visual.spec.ts/foundation-narrow-firefox-linux.png
b5d98f8d2884d0ffed113ac168522e689c5f528753fe261c78f71e4a485e1441  visual.spec.ts/foundation-tablet-webkit-linux.png
7a00e70913894280fc407553957ab479dcf8712221795bdfd5909fb6ac609e4a  visual.spec.ts/not-found-desktop-chromium-linux.png
592a11536a9bca7bd9060230d8567b1fd935113c5e8c92e602a1abfd7fc6208d  visual.spec.ts/not-found-desktop-firefox-linux.png
3f6f05b12e1e1dc50fb02b64853cd754c268f06fe6e121b92901b2f423b061dd  visual.spec.ts/not-found-desktop-webkit-linux.png
d3505999927386ec2158bd24b4455cfb45032cfa2db364e7f992e88930176e4c  visual.spec.ts/not-found-mobile-chromium-linux.png
929dfee79931942363dd56a2a1bea8dcfabfe3ad5a6346e0c2930ef2294771de  visual.spec.ts/not-found-mobile-webkit-linux.png
057ddcd5f7b7d9f5e037be1cb831dee656d4586892ffd8afb956fdee5c3cca73  visual.spec.ts/not-found-narrow-firefox-linux.png
c1b7fd2454f105f1f4fc88e5d569250711f22a281837fb4cd03ac473f7e05a7e  visual.spec.ts/not-found-tablet-webkit-linux.png
87016474c26fd1d3865dce00f5e3aedb7ff63ad76072f8677e7887f09389028c  visual.spec.ts/studio-dark-desktop-chromium-linux.png
ab6f61b29741493290fe8821f51c915ab1ddc18392089e5dcd9d3f222cc4e374  visual.spec.ts/studio-dark-desktop-firefox-linux.png
e6b6416362efa645089873091f1cad16450342dfc32564b546095418694fc30a  visual.spec.ts/studio-dark-desktop-webkit-linux.png
aa392db75a244a2ce4bd6c24325d01a94a26ad9c4ac7dc5e6cefeb09a3b8a9dd  visual.spec.ts/studio-dark-mobile-chromium-linux.png
c8312a13b708d719a8efc72170a07861f559c66c29227ff1c508e51a82891592  visual.spec.ts/studio-dark-mobile-webkit-linux.png
54b41f20b5511b5ad143f4cace3d8178c24efc5e090d04d74f318b843257b5f7  visual.spec.ts/studio-dark-narrow-firefox-linux.png
7126fb9c6d6f24934774d5f103f05105d7f01e338f8d02ccf76885924c2525cc  visual.spec.ts/studio-dark-tablet-webkit-linux.png
937a8a2b84f55316dc1447af336911070ba204da386fec522db3b2f22b894da8  visual.spec.ts/studio-light-desktop-chromium-linux.png
b39b0e28d60289eaa67fae862ea06d80015c1c658568b49a899a2bb96af11418  visual.spec.ts/studio-light-desktop-firefox-linux.png
2f5d3c9ce7a69c1d40de6045068006b5a68a5a3b5646534f0a7aa2f0b21c0c42  visual.spec.ts/studio-light-desktop-webkit-linux.png
296e74aef0081c3d489626364d4719d1c8a3a74150acc4a12de3827a0a8335e6  visual.spec.ts/studio-light-mobile-chromium-linux.png
82d8f97be9f3654af62a10f80968a498dbe6f49a22cffdd5570d70f79c692db6  visual.spec.ts/studio-light-mobile-webkit-linux.png
32bd3f596c96fe62d24b3d6aa48b5117f314acdc0999c859e221dbf3a5283397  visual.spec.ts/studio-light-narrow-firefox-linux.png
21c6f18b37eaaa754c345bd10abc75d9ba5359ca4b1a5ba0006bae98f65c0d6b  visual.spec.ts/studio-light-tablet-webkit-linux.png
```
