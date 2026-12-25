// SPDX-FileCopyrightText: 2026 Marcel Petrick <mail@marcelpetrick.it>
// SPDX-License-Identifier: GPL-3.0-or-later

/**
 * A stage for the 3D views without a graphics card: Babylon's NullEngine computes the whole scene
 * (nodes, meshes, materials) and only skips the drawing. The helpers turn a scene into short lines
 * of text, so a test can compare how something looks — every part, its place, size and colour.
 */
import { painted, short } from './browser';
import './quiet';
import { NullEngine, NullEngineOptions } from '@babylonjs/core/Engines/nullEngine';
import { StandardMaterial } from '@babylonjs/core/Materials/standardMaterial';
import type { DynamicTexture } from '@babylonjs/core/Materials/Textures/dynamicTexture';
import type { Texture } from '@babylonjs/core/Materials/Textures/texture';
import type { Color3 } from '@babylonjs/core/Maths/math.color';
import type { Vector3 } from '@babylonjs/core/Maths/math.vector';
import { InstancedMesh } from '@babylonjs/core/Meshes/instancedMesh';
import { Mesh } from '@babylonjs/core/Meshes/mesh';
import { TransformNode } from '@babylonjs/core/Meshes/transformNode';
import type { Node } from '@babylonjs/core/node';
import { Scene } from '@babylonjs/core/scene';
import { Kit } from '../../src/render/kit';

export function newKit(): Kit {
  const engine = new NullEngine(Object.assign(new NullEngineOptions(), { renderWidth: 640, renderHeight: 360 }));
  return new Kit(new Scene(engine));
}

export function xyz(v: Vector3): [number, number, number] {
  return [short(v.x), short(v.y), short(v.z)];
}

function hex(color: Color3): string {
  return color.toHexString().toLowerCase();
}

/** Position, and turn and scale where there are any, then the size of the untransformed shape and its material. */
function line(node: Node): string {
  if (!(node instanceof TransformNode)) return node.name;
  const parts = [node.name, `at ${xyz(node.position).join(' ')}`];
  const turn = xyz(node.rotation);
  if (turn.some((n) => n !== 0)) parts.push(`turned ${turn.join(' ')}`);
  const scale = xyz(node.scaling);
  if (scale.some((n) => n !== 1)) parts.push(`scaled ${scale.join(' ')}`);
  if (node instanceof Mesh || node instanceof InstancedMesh) {
    const box = node.getRawBoundingInfo().boundingBox;
    parts.push(`from ${xyz(box.minimum).join(' ')} to ${xyz(box.maximum).join(' ')}`, `corners ${node.getTotalVertices()}`);
    if (node.material) parts.push(`in ${node.material.name}`);
    if (node.isPickable) parts.push('pickable');
    if (!node.isVisible) parts.push('invisible');
    if (node.visibility !== 1) parts.push(`visibility ${short(node.visibility)}`);
    if (node.alphaIndex < 1000) parts.push(`layer ${node.alphaIndex}`);
  }
  if (!node.isEnabled(false)) parts.push('hidden');
  return parts.join(', ');
}

/** A node and everything below it, one indented line each. */
export function look(node: Node, depth = 0): string[] {
  return [`${'  '.repeat(depth)}${line(node)}`, ...node.getChildren(undefined, true).flatMap((child) => look(child, depth + 1))];
}

export function material(scene: Scene, name: string): StandardMaterial {
  const found = scene.getMaterialByName(name);
  if (!(found instanceof StandardMaterial)) throw new Error(`no material ${name}; there are ${scene.materials.map((m) => m.name).join(', ')}`);
  return found;
}

/** Colours and transparency of every material in the scene, one line each. */
export function palette(scene: Scene): string[] {
  return scene.materials.map(({ name }) => {
    const it = material(scene, name);
    const parts = [`${it.name}: ${hex(it.diffuseColor)}`, `glow ${hex(it.emissiveColor)}`, `shine ${hex(it.specularColor)} ${it.specularPower}`];
    if (it.alpha !== 1) parts.push(`alpha ${short(it.alpha)}`);
    if (!it.backFaceCulling) parts.push('both sides');
    if (it.disableLighting) parts.push('unlit');
    if (it.useAlphaFromDiffuseTexture) parts.push('alpha from texture');
    const texture = it.diffuseTexture as Texture | null;
    if (texture) {
      parts.push(`texture ${texture.name} ${texture.getSize().width}x${texture.getSize().height} x${texture.uScale} y${texture.vScale}`);
      if (texture.hasAlpha) parts.push('with holes');
      if (it.emissiveTexture === texture) parts.push('glowing');
    }
    return parts.join(', ');
  });
}

/** The canvas calls that painted a material. */
export function painting(scene: Scene, name: string): string[] {
  const texture = material(scene, name).diffuseTexture as DynamicTexture;
  return painted(texture.getContext().canvas as HTMLCanvasElement);
}

/**
 * The pieces of a merged decoration, one line per material: how many corners, the box around them,
 * their centre and how far they spread. Moving, turning or resizing any part changes its line.
 */
export function pieces(merged: Mesh): string[] {
  const at = merged.getVerticesData('position') ?? [];
  return merged.subMeshes.map((piece) => {
    const axes = [0, 1, 2].map((axis) => {
      const values = Array.from({ length: piece.verticesCount }, (_, i) => at[(piece.verticesStart + i) * 3 + axis] ?? NaN);
      const centre = values.reduce((sum, v) => sum + v, 0) / values.length;
      const spread = Math.sqrt(values.reduce((sum, v) => sum + (v - centre) ** 2, 0) / values.length);
      return { min: Math.min(...values), max: Math.max(...values), centre, spread };
    });
    const row = (key: 'min' | 'max' | 'centre' | 'spread') => axes.map((axis) => short(axis[key])).join(' ');
    const name = piece.getMaterial()?.name ?? 'nothing';
    return `${name}: corners ${piece.verticesCount}, from ${row('min')} to ${row('max')}, centre ${row('centre')}, spread ${row('spread')}`;
  });
}

/** The descendants with this name, in the order they were built. */
export function parts(node: TransformNode, name: string): TransformNode[] {
  return node.getDescendants(false).filter((n): n is TransformNode => n instanceof TransformNode && n.name === name);
}

export function part(node: TransformNode, name: string): TransformNode {
  const [first] = parts(node, name);
  if (!first) throw new Error(`${node.name} has no ${name}`);
  return first;
}

export function mesh(node: TransformNode, name: string): Mesh {
  const found = part(node, name);
  if (!(found instanceof Mesh)) throw new Error(`${name} in ${node.name} is not a mesh`);
  return found;
}
