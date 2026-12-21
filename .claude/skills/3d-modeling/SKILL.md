---
name: 3d-modeling
description: Model 3D objects and scenes in Blender with Python, in passes, and check every pass by looking at renders. Use when the user asks for a 3D model, 3D asset, Blender scene, GLB or STL, low-poly art, a product model, a 3D-printable part or a 3D object for a website.
---

# 3D modeling in passes

You build 3D by writing Blender Python, through a Blender MCP server or headless with `blender -b -P script.py`.
Bad results come from doing everything in one script without looking. Work in passes and look after each one.

## 1. Ask once, then work

If any of these are missing, ask for all of them in one message, then do not ask again:
- What is it for: website, game, render or 3D print? This decides triangles, materials and file format.
- Style: realistic, toy, low-poly, clay. One reference image is worth more than ten adjectives.
- Real size, for anything that gets printed or has to fit something.

With no reference, look one up or write down the real object's parts and proportions before modeling.

## 2. Pick the method for the shape

| Shape | Method |
|---|---|
| Machines, furniture, products | Primitives + booleans + bevel modifier. Do not sculpt. |
| Cups, pots, lenses, bottles | Spin a profile curve around an axis |
| Cables, handles, arms, stems | Bezier curve with a round bevel |
| Animals, soft toys, characters | Overlapping volumes, voxel remesh, smooth, then sculpt details |
| Plants, shells, anything ribbed | Build the mesh from a formula |
| Low-poly scenes | Few sides, flat shading, jittered vertices. No bevels. |
| Printed parts | Named parameters in millimetres, booleans, watertight check |
| Realistic people, complex organic shapes | Start from a library model or a text-to-3D tool, then edit |

## 3. Four passes

1. **Blockout.** Plain boxes and cylinders only. Get proportions and silhouette right. Render and compare.
2. **Shapes.** Replace blocks with real forms. Add the parts that tell people what it is: joints, dials, seams, screws.
3. **Edges.** No real object has a perfectly sharp edge. Bevel every hard edge, 3 to 5 segments,
   width about 2 to 10% of the part. Shade smooth by angle (40 degrees).
4. **Materials and light.** 4 to 7 materials. Vary roughness, not only colour: rubber 0.6 to 0.9, enamel 0.3,
   polished metal 0.25 with metallic 1. Three area lights: warm key, cool fill, rim from behind.

Do not start a pass until the one before it looks right.

## 4. Look at it, every pass

- Render or screenshot front, side and three-quarter views. Open the images. Do not judge from code.
- With a reference: match the camera angle first, then put both images side by side and list the differences.
- Check for: floating or sunken parts, parts poking through others, wrong proportions, flickering faces
  (two surfaces in the same place), black or inside-out faces, everything the same roughness.
- Fix the three worst problems, render again. Stop when the list only has nitpicks.

## 5. Code rules

- Work in an empty scene or a new collection. Never delete the user's objects. Save the file before you start.
- One function per part type (`box`, `cylinder`, `tube`, `lathe`). Name every object after what it is.
- Put sizes, colours and counts in named values at the top, so changes are one line.
- Seed all randomness.
- Booleans fail on faces that lie exactly on top of each other. Offset by a hair or cut oversize and trim once.
- Cut holes before you bevel, so the cut edge gets rounded too.

## 6. Export checks

- **Web (GLB):** apply modifiers, under 50k triangles and 1 MB for one object. Compress with
  `npx @gltf-transform/cli optimize in.glb out.glb --compress quantize`.
- **Game (GLB, FBX):** agree on a triangle budget first. Apply scale, put the origin at the base.
- **3D print (STL):** every edge must touch exactly two faces. Check it in code and report the result.
  Walls 1.2 mm or thicker, overhangs under 45 degrees, +0.2 mm on holes that must fit something.
- Open the exported file again and confirm triangle count and size. Do not assume the export worked.

## 7. Report

Give the file paths, triangle count, size, the passes you did, and the two weakest spots with how to fix them.

---
Made by awesomeclaude.ai. Live models with their scripts: https://awesomeclaude.ai/how-to/create-3d-with-claude
