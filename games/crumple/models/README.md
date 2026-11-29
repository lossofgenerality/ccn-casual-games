# The vehicles of Crumple Crossing

*CCN Casual Games · updated 29 November 2026, 22:15 (Europe/Dublin)*

1. **Where they come from.** Every vehicle drawn in the game is an open-source model from its public source on GitHub:\
   1.1. `sports-car.glb`: **Car Concept** by Eric Chadwick, © 2024 Darmstadt Graphics Group GmbH, from the Khronos glTF Sample Assets (https://github.com/KhronosGroup/glTF-Sample-Assets, `Models/CarConcept`), under the Creative Commons Attribution 4.0 International licence, `LICENSE-khronos-car-concept.txt`.\
   1.2. `suv.glb`, `fire-truck.glb`, `bus.glb`: the **SUV**, **Fire truck** and **Bus** by Nate Koenig (Open Source Robotics Foundation), from the Gazebo model library (https://github.com/osrf/gazebo_models, commit `8163eb4`), under the Creative Commons Attribution 3.0 Unported licence, `LICENSE-gazebo-models.txt`.
2. **What was changed,** as the licences ask to be stated:\
   2.1. the Car Concept: its interior, engine, number plate and steering emblem removed; its Khronos and 3D Commerce logos (trademarks of the Khronos Group, not licensed for use) replaced by plain images; its material variants reduced to the first; its geometry simplified from about 158 000 to about 26 000 triangles (meshoptimizer); its front wheels redrawn from its rear ones (the model's are turned);\
   2.2. every model: turned to stand on y = 0 facing +z, in metres (the Gazebo models from OBJ, by obj2gltf, scaled 0.06, 0.08 and 0.01); its body gathered into one node `Body` and its wheels into `WheelFL`, `WheelFR`, `WheelRL`, `WheelRR`, each centred on its node; textures cut to at most 1024 pixels;\
   2.3. in play, each body is cut into finer triangles and bent by the game's physics, and the sports car's paint takes one of six colours.
3. **No endorsement.** Neither the Khronos Group, the Darmstadt Graphics Group, Open Robotics nor Nate Koenig endorses CCN or this game.
3b. **The monster trucks are CCN's own**, made in code in `monster.js` to Monster Jam's proportions; the flattened wrecks of the Monster race are the sports car, squashed by the physics.
4. **The physics depends on nothing in these files:** the cars' frames are in `crumple-rules.js`. The train, the road, the crossing, the walls and the pillar are CCN's own, drawn in `crumple.js`; the Sunset Circuit and the Monster Bowl in `tracks.js`.

---
© Computational Classnotes · CC BY-NC-SA 4.0 (this note); the models under their own licences, as above.
