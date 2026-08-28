import { HOSPITAL_NODES, HOSPITAL_EDGES } from '../data/hospitalLayout';
import { HospitalNode } from '../types';

export interface PathResult {
  nodeIds: string[];
  coordinates: { x: number; z: number }[];
  totalDistanceMeters: number;
  estimatedSeconds: number;
  instructions: NavigationInstruction[];
}

export interface NavigationInstruction {
  stepIndex: number;
  fromNodeId: string;
  toNodeId: string;
  text: string;
  distanceMeters: number;
  turnType: 'straight' | 'left' | 'right' | 'slight_left' | 'slight_right' | 'u_turn' | 'arrive';
  nodeName: string;
}

// Build adjacency graph from edges
interface GraphEdge {
  target: string;
  weight: number;
}

const adjacencyList: Map<string, GraphEdge[]> = new Map();

function initGraph() {
  if (adjacencyList.size > 0) return;

  HOSPITAL_NODES.forEach((node) => {
    adjacencyList.set(node.id, []);
  });

  HOSPITAL_EDGES.forEach((edge) => {
    if (!edge.isWalkable) return;
    const listFrom = adjacencyList.get(edge.from);
    const listTo = adjacencyList.get(edge.to);

    if (listFrom) listFrom.push({ target: edge.to, weight: edge.distance });
    if (listTo) listTo.push({ target: edge.from, weight: edge.distance });
  });
}

initGraph();

/**
 * Dijkstra's Algorithm for computing the shortest valid walkable path
 */
export function calculateShortestPath(startNodeId: string, targetNodeId: string): PathResult | null {
  initGraph();

  if (startNodeId === targetNodeId) {
    const node = HOSPITAL_NODES.find((n) => n.id === startNodeId);
    if (!node) return null;
    return {
      nodeIds: [startNodeId],
      coordinates: [{ x: node.x, z: node.z }],
      totalDistanceMeters: 0,
      estimatedSeconds: 0,
      instructions: [
        {
          stepIndex: 0,
          fromNodeId: startNodeId,
          toNodeId: targetNodeId,
          text: `You have arrived at ${node.name}`,
          distanceMeters: 0,
          turnType: 'arrive',
          nodeName: node.name,
        },
      ],
    };
  }

  const distances: Map<string, number> = new Map();
  const previous: Map<string, string | null> = new Map();
  const unvisited: Set<string> = new Set();

  HOSPITAL_NODES.forEach((node) => {
    distances.set(node.id, Infinity);
    previous.set(node.id, null);
    unvisited.add(node.id);
  });

  distances.set(startNodeId, 0);

  while (unvisited.size > 0) {
    // Find node with minimum distance
    let closestNodeId: string | null = null;
    let minDistance = Infinity;

    unvisited.forEach((nodeId) => {
      const dist = distances.get(nodeId) ?? Infinity;
      if (dist < minDistance) {
        minDistance = dist;
        closestNodeId = nodeId;
      }
    });

    if (!closestNodeId || minDistance === Infinity) break;
    if (closestNodeId === targetNodeId) break;

    unvisited.delete(closestNodeId);

    const neighbors = adjacencyList.get(closestNodeId) || [];
    for (const neighbor of neighbors) {
      if (!unvisited.has(neighbor.target)) continue;

      const alt = minDistance + neighbor.weight;
      if (alt < (distances.get(neighbor.target) ?? Infinity)) {
        distances.set(neighbor.target, alt);
        previous.set(neighbor.target, closestNodeId);
      }
    }
  }

  // Reconstruct path
  const path: string[] = [];
  let current: string | null = targetNodeId;

  while (current) {
    path.unshift(current);
    current = previous.get(current) ?? null;
  }

  if (path[0] !== startNodeId) {
    return null; // Path unreachable
  }

  const coordinates: { x: number; z: number }[] = [];
  path.forEach((nodeId) => {
    const node = HOSPITAL_NODES.find((n) => n.id === nodeId);
    if (node) coordinates.push({ x: node.x, z: node.z });
  });

  const totalDist = distances.get(targetNodeId) ?? 0;
  // Average indoor walking speed: 1.2 m/s
  const estimatedSeconds = Math.round(totalDist / 1.2);

  const instructions = generateInstructions(path);

  return {
    nodeIds: path,
    coordinates,
    totalDistanceMeters: Math.round(totalDist),
    estimatedSeconds,
    instructions,
  };
}

/**
 * Generate human-readable step-by-step turn directions
 */
function generateInstructions(pathNodeIds: string[]): NavigationInstruction[] {
  const instructions: NavigationInstruction[] = [];
  const nodes = pathNodeIds.map((id) => HOSPITAL_NODES.find((n) => n.id === id)!);

  for (let i = 0; i < nodes.length - 1; i++) {
    const curr = nodes[i];
    const next = nodes[i + 1];
    const dist = Math.hypot(next.x - curr.x, next.z - curr.z);

    let turnType: NavigationInstruction['turnType'] = 'straight';
    let text = `Walk straight towards ${next.name} (${Math.round(dist)}m)`;

    if (i > 0) {
      const prev = nodes[i - 1];
      const v1x = curr.x - prev.x;
      const v1z = curr.z - prev.z;
      const v2x = next.x - curr.x;
      const v2z = next.z - curr.z;

      const angle1 = Math.atan2(v1z, v1x);
      const angle2 = Math.atan2(v2z, v2x);
      let diff = angle2 - angle1;

      while (diff > Math.PI) diff -= 2 * Math.PI;
      while (diff < -Math.PI) diff += 2 * Math.PI;

      const deg = (diff * 180) / Math.PI;

      if (deg > 45 && deg <= 135) {
        turnType = 'right';
        text = `Turn right at ${curr.name} into ${next.department} hallway (${Math.round(dist)}m)`;
      } else if (deg >= -135 && deg < -45) {
        turnType = 'left';
        text = `Turn left at ${curr.name} into ${next.department} hallway (${Math.round(dist)}m)`;
      } else if (deg > 20 && deg <= 45) {
        turnType = 'slight_right';
        text = `Bear slightly right towards ${next.name} (${Math.round(dist)}m)`;
      } else if (deg >= -45 && deg < -20) {
        turnType = 'slight_left';
        text = `Bear slightly left towards ${next.name} (${Math.round(dist)}m)`;
      } else if (Math.abs(deg) > 135) {
        turnType = 'u_turn';
        text = `Make a U-turn at ${curr.name} and proceed to ${next.name}`;
      }
    } else {
      text = `Depart from ${curr.name} and proceed along corridor towards ${next.name} (${Math.round(dist)}m)`;
    }

    instructions.push({
      stepIndex: i,
      fromNodeId: curr.id,
      toNodeId: next.id,
      text,
      distanceMeters: Math.round(dist),
      turnType,
      nodeName: next.name,
    });
  }

  const finalNode = nodes[nodes.length - 1];
  instructions.push({
    stepIndex: nodes.length - 1,
    fromNodeId: finalNode.id,
    toNodeId: finalNode.id,
    text: `Arrive at your destination: ${finalNode.name} (${finalNode.department})`,
    distanceMeters: 0,
    turnType: 'arrive',
    nodeName: finalNode.name,
  });

  return instructions;
}

/**
 * Finds closest hospital graph node to any (x, z) point
 */
export function findNearestNode(x: number, z: number): HospitalNode {
  let nearest = HOSPITAL_NODES[0];
  let minDistance = Infinity;

  for (const node of HOSPITAL_NODES) {
    const d = Math.hypot(node.x - x, node.z - z);
    if (d < minDistance) {
      minDistance = d;
      nearest = node;
    }
  }

  return nearest;
}

/**
 * Calculate distance from point (px, pz) to line segment (x1, z1) -> (x2, z2)
 */
export function distanceToSegment(
  px: number,
  pz: number,
  x1: number,
  z1: number,
  x2: number,
  z2: number
): { distance: number; projection: { x: number; z: number } } {
  const l2 = (x2 - x1) * (x2 - x1) + (z2 - z1) * (z2 - z1);
  if (l2 === 0) return { distance: Math.hypot(px - x1, pz - z1), projection: { x: x1, z: z1 } };

  let t = ((px - x1) * (x2 - x1) + (pz - z1) * (z2 - z1)) / l2;
  t = Math.max(0, Math.min(1, t));

  const projX = x1 + t * (x2 - x1);
  const projZ = z1 + t * (z2 - z1);

  return {
    distance: Math.hypot(px - projX, pz - projZ),
    projection: { x: projX, z: projZ },
  };
}

/**
 * WRONG DIRECTION DETECTION ENGINE
 * Compares current position and movement against recommended route segments.
 */
export function checkWrongDirection(
  currentPos: { x: number; z: number },
  lastPos: { x: number; z: number },
  pathCoordinates: { x: number; z: number }[],
  currentWaypointIndex: number
): {
  isWrong: boolean;
  reason?: string;
  minDistanceToPath: number;
  suggestedHeading?: string;
  isDeviatedFar: boolean;
} {
  if (pathCoordinates.length < 2) {
    return { isWrong: false, minDistanceToPath: 0, isDeviatedFar: false };
  }

  // 1. Check distance from active path segments
  let minDistanceToPath = Infinity;
  for (let i = 0; i < pathCoordinates.length - 1; i++) {
    const segStart = pathCoordinates[i];
    const segEnd = pathCoordinates[i + 1];
    const { distance } = distanceToSegment(
      currentPos.x,
      currentPos.z,
      segStart.x,
      segStart.z,
      segEnd.x,
      segEnd.z
    );
    if (distance < minDistanceToPath) {
      minDistanceToPath = distance;
    }
  }

  // If patient has wandered more than 4.5 meters off the corridor path
  if (minDistanceToPath > 4.5) {
    return {
      isWrong: true,
      reason: 'Off-path deviation: You have left the designated hospital corridor.',
      minDistanceToPath,
      suggestedHeading: 'Return to the highlighted hospital hallway',
      isDeviatedFar: true,
    };
  }

  // 2. Check movement vector direction against active waypoint target
  const moveDx = currentPos.x - lastPos.x;
  const moveDz = currentPos.z - lastPos.z;
  const moveDist = Math.hypot(moveDx, moveDz);

  if (moveDist > 0.1 && currentWaypointIndex < pathCoordinates.length) {
    const target = pathCoordinates[currentWaypointIndex];
    const toTargetDx = target.x - currentPos.x;
    const toTargetDz = target.z - currentPos.z;
    const toTargetDist = Math.hypot(toTargetDx, toTargetDz);

    if (toTargetDist > 0.5) {
      // Dot product of movement vector and vector to target
      const dot = (moveDx * toTargetDx + moveDz * toTargetDz) / (moveDist * toTargetDist);

      // If moving in opposite direction (dot < -0.3)
      if (dot < -0.3) {
        // Calculate cardinal heading
        let heading = 'the opposite direction';
        if (Math.abs(toTargetDx) > Math.abs(toTargetDz)) {
          heading = toTargetDx > 0 ? 'East corridor' : 'West corridor';
        } else {
          heading = toTargetDz > 0 ? 'South concourse' : 'North wing';
        }

        return {
          isWrong: true,
          reason: 'Wrong direction: Moving away from current navigation milestone.',
          minDistanceToPath,
          suggestedHeading: `Turn around and proceed towards ${heading}`,
          isDeviatedFar: false,
        };
      }
    }
  }

  return {
    isWrong: false,
    minDistanceToPath,
    isDeviatedFar: false,
  };
}
