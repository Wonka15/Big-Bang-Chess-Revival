# Blender Low-Poly Chess Piece Workshop

This folder contains the editable source generator for the Sun and Moon chess-piece collection.

## Generate the Blender project

1. Install Blender 3.6 LTS or newer.
2. Open Blender.
3. Select the **Scripting** workspace.
4. Open `generate_pieces.py`.
5. Press **Run Script**.

The script creates an `output/` folder containing:

- `BigBangChess_Pieces.blend` — native Blender project with 12 individually named, editable mesh objects.
- `BigBangChess_Pieces.glb` — glTF binary export for the browser and desktop renderer.

You can also run the script from a terminal if Blender's command-line executable is available:

```sh
blender --background --python blender/generate_pieces.py
```

## Mesh design standards

- Six distinct silhouettes: King, Queen, Rook, Bishop, Knight, Pawn.
- Separate Sun and Moon material variants.
- 12-sided rotational profiles for low polygon counts.
- Flat shading; no subdivision surface modifiers.
- Piece origin at the center of its base; Z-up orientation.
- Individually named mesh objects and named component geometry.
- Recalculated normals and coincident-vertex cleanup when each piece is joined.
- No decimation modifier or hidden high-resolution source mesh.

The pieces are intentionally stylized and readable at small screen sizes. The Knight has a clear horse-head profile; the Bishop has a diagonal mitre accent; the Rook has battlement-like shoulders; the Queen has a five-point crown; the King has a cross; the Pawn has a single rounded head.

## Editing

In Blender's Outliner, select any object such as `KNIGHT_SUN` or `QUEEN_MOON`. Press **Tab** to edit its mesh. The body and accent pieces are joined into one object but remain separate mesh islands where appropriate, so they can be selected and edited independently.

To keep the collection light, the script uses simple geometry and shared materials rather than dense sculpted meshes. The GLB export is intended for realtime use; keep the .blend file as the editable master.

## Important current integration note

The browser currently draws its pieces procedurally in Three.js. This Blender script creates the editable artist source and a GLB export, but the GLB is not yet automatically generated or loaded by the hosted browser build. That integration should follow after the Blender-generated asset has been reviewed and validated. This avoids silently shipping an unreviewed mesh pack.
