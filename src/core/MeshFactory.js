import { SignboardMeshes } from './meshes/SignboardMeshes.js';
import { SpookyAvatarMeshes } from './meshes/SpookyAvatarMeshes.js';
import { HolidayMeshes } from './meshes/HolidayMeshes.js';
import { CharacterBlockMeshes } from './meshes/CharacterBlockMeshes.js';
import { VoxelCircuitMeshes } from './meshes/VoxelCircuitMeshes.js';
import { LegoMickeyArcadeMeshes } from './meshes/LegoMickeyArcadeMeshes.js';

/**
 * Procedural 3D Toy-Style MeshFactory (modular barrel).
 * Composes focused mesh builders onto a single object so all existing callers remain 100% compatible.
 */
export const MeshFactory = {
  ...SignboardMeshes,
  ...SpookyAvatarMeshes,
  ...HolidayMeshes,
  ...CharacterBlockMeshes,
  ...VoxelCircuitMeshes,
  ...LegoMickeyArcadeMeshes
};
