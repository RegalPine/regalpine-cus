/**
 * 兼容 shim：色彩工件实现已沉淀至 @cus/export/artifacts（Phase 3A 下沉）。
 *
 * 保留此入口以维持既有 designer / tests 的相对 import 路径不变（AC-14）。
 * 这里是 `export {} from` 转发而非第二份算法体，故不违反 AC-12「无双副本」。
 * 新代码请直接使用 @cus/export。
 */
export {
  ARTIFACT_KINDS,
  buildBoundarySvg,
  buildCubeLut,
  buildGamutGltf,
  buildGamutMesh,
  buildIccProfile,
  profileMatrix,
  validateColorArtifact,
  validateCubeLut,
  validateGltf,
  validateIccProfile,
  validateSvg,
  type ArtifactKind,
  type ArtifactValidation,
  type BoundarySvgOptions,
  type CubeLutOptions,
  type GamutMesh,
  type IccProfileOptions,
} from "@cus/export";
