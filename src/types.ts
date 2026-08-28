export type NodeType = 'checkpoint' | 'intersection' | 'room' | 'entrance' | 'elevator' | 'emergency';

export type DepartmentType =
  | 'General'
  | 'Registration'
  | 'Emergency'
  | 'Radiology'
  | 'Pathology'
  | 'Outpatient OPD'
  | 'Cardiology'
  | 'Physiotherapy'
  | 'Inpatient Ward'
  | 'Pharmacy';

export interface HospitalNode {
  id: string;
  name: string;
  code: string;
  type: NodeType;
  department: DepartmentType;
  x: number; // 3D coordinates in meters
  z: number;
  floor: number;
  label: string;
  description: string;
  isQRCheckpoint: boolean;
  qrData?: string;
  crowdLevel: 'Low' | 'Moderate' | 'High';
  waitTimeMin: number;
}

export interface HospitalEdge {
  from: string;
  to: string;
  distance: number; // in meters
  isWalkable: boolean;
  type: 'corridor' | 'door' | 'intersection';
}

export interface HospitalRoom {
  id: string;
  name: string;
  code: string;
  department: DepartmentType;
  minX: number;
  maxX: number;
  minZ: number;
  maxZ: number;
  color: string;
  doorPosition: { x: number; z: number };
  iconName: string;
  description: string;
}

export interface WallSegment {
  startX: number;
  startZ: number;
  endX: number;
  endZ: number;
  height?: number;
  thickness?: number;
  isInterior?: boolean;
}

export interface Patient {
  id: string;
  name: string;
  age: number;
  gender: 'Male' | 'Female' | 'Other';
  patientType?: 'New Patient' | 'Existing Patient';
  department: DepartmentType;
  destinationNodeId: string;
  requiredServices: string[];
  registrationTime: string;
  tokenNumber?: string;
  isRegistered?: boolean;
}

export type NavigationStatus =
  | 'idle'
  | 'ready'
  | 'navigating'
  | 'wrong_direction'
  | 'recalculating'
  | 'arrived'
  | 'emergency';

export interface NavigationState {
  currentPosition: { x: number; z: number };
  currentNodeId: string | null;
  targetNodeId: string;
  pathNodeIds: string[];
  pathCoordinates: { x: number; z: number }[];
  currentWaypointIndex: number;
  status: NavigationStatus;
  isAutoWalking: boolean;
  walkSpeed: number; // meters per second
  distanceRemainingMeters: number;
  estimatedTimeSeconds: number;
  nextInstruction: string;
  turnDirection: 'straight' | 'left' | 'right' | 'slight_left' | 'slight_right' | 'u_turn' | 'arrive';
  wrongDirectionAlert: {
    active: boolean;
    message: string;
    deviationAngle?: number;
    recommendedHeading?: string;
  };
  lastScannedCheckpoint: string | null;
  isEmergency: boolean;
  journeyCompleted: boolean;
}

export interface JourneyStep {
  id: string;
  name: string;
  department: DepartmentType;
  nodeId: string;
  status: 'completed' | 'current' | 'upcoming';
  estimatedWaitTime: number;
  notes?: string;
}

export interface CrowdDepartment {
  id: string;
  name: string;
  department: DepartmentType;
  crowdLevel: 'Low' | 'Moderate' | 'High';
  waitTimeMin: number;
  queueCount: number;
  aiOptimalTime: string;
  statusColor: string;
}

export interface AdminSession {
  id: string;
  patientName: string;
  currentLocationName: string;
  destinationName: string;
  status: NavigationStatus;
  progressPercent: number;
  startTime: string;
}
