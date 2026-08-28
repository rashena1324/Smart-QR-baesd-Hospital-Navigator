import React, { useState } from 'react';
import {
  UserCheck,
  User,
  Hash,
  Building2,
  MapPin,
  Clock,
  Sparkles,
  ArrowRight,
  ShieldCheck,
  CheckCircle2,
  Users,
  Layers,
  AlertCircle,
  RefreshCw,
  Stethoscope,
  Activity,
  Heart,
  Pill,
  Syringe,
  FileText,
} from 'lucide-react';
import { DepartmentType, Patient } from '../types';
import { HOSPITAL_NODES, CROWD_DEPARTMENTS, findHospitalNode } from '../data/hospitalLayout';

interface PatientRegistrationProps {
  onRegister: (patient: Patient) => void;
  currentPatient: Patient | null;
}

interface ServiceMapping {
  id: string;
  name: string;
  department: DepartmentType;
  destinationNodeId: string;
  icon: string;
  description: string;
}

export const CLINICAL_SERVICES: ServiceMapping[] = [
  {
    id: 'blood_test',
    name: 'Diagnostic Blood Test / Phlebotomy',
    department: 'Pathology',
    destinationNodeId: 'laboratory',
    icon: 'Syringe',
    description: 'CBC, Lipid profile, biochemistry & pathology sample collection',
  },
  {
    id: 'xray_ct',
    name: 'Digital Chest X-Ray / CT Scan',
    department: 'Radiology',
    destinationNodeId: 'xray',
    icon: 'Layers',
    description: 'Diagnostic radiography, CT scan imaging & ultrasound scan',
  },
  {
    id: 'opd_consult',
    name: 'General Doctor Consultation (OPD)',
    department: 'Outpatient OPD',
    destinationNodeId: 'consultation',
    icon: 'Stethoscope',
    description: 'General physician examination, specialist review & diagnosis',
  },
  {
    id: 'cardiology_ecg',
    name: 'Cardiology Checkup & ECG Doppler',
    department: 'Cardiology',
    destinationNodeId: 'cardiology',
    icon: 'Heart',
    description: 'ECG recording, echocardiogram & cardiac specialist consultation',
  },
  {
    id: 'pharmacy_pickup',
    name: 'Prescription & Medication Fulfillment',
    department: 'Pharmacy',
    destinationNodeId: 'pharmacy',
    icon: 'Pill',
    description: 'Dispensary medication pickup and digital billing counter',
  },
  {
    id: 'physiotherapy_rehab',
    name: 'Physiotherapy & Mobility Rehabilitation',
    department: 'Physiotherapy',
    destinationNodeId: 'physiotherapy',
    icon: 'Activity',
    description: 'Kinesiotherapy, muscle recovery & post-fracture physical therapy',
  },
  {
    id: 'inpatient_wards',
    name: 'Inpatient Ward Admission / Day Bed',
    department: 'Inpatient Ward',
    destinationNodeId: 'wards',
    icon: 'Building2',
    description: 'General inpatient wards, day observation & nursing station',
  },
  {
    id: 'emergency_trauma',
    name: 'Emergency Urgent Care / Trauma Bay',
    department: 'Emergency',
    destinationNodeId: 'emergency',
    icon: 'AlertCircle',
    description: 'Immediate critical triage and urgent trauma medical care',
  },
];

export const PatientRegistration: React.FC<PatientRegistrationProps> = ({
  onRegister,
  currentPatient,
}) => {
  // Form fields starting clean (no fake pre-filled names!)
  const [name, setName] = useState(
    currentPatient?.isRegistered ? currentPatient.name : ''
  );
  const [patientId, setPatientId] = useState(
    currentPatient?.id || `MED-${Math.floor(10000 + Math.random() * 90000)}`
  );
  const [age, setAge] = useState<string>(
    currentPatient?.isRegistered && currentPatient?.age ? String(currentPatient.age) : ''
  );
  const [gender, setGender] = useState<'Male' | 'Female' | 'Other'>(
    currentPatient?.gender || 'Male'
  );
  const [patientType, setPatientType] = useState<'New Patient' | 'Existing Patient'>(
    currentPatient?.patientType || 'New Patient'
  );

  // Selected primary clinical service (Default to Blood Test to showcase smart department mapping)
  const [selectedServiceId, setSelectedServiceId] = useState<string>('blood_test');

  // Mapped Department & Destination
  const activeService = CLINICAL_SERVICES.find((s) => s.id === selectedServiceId) || CLINICAL_SERVICES[0];
  const [department, setDepartment] = useState<DepartmentType>(activeService.department);
  const [destinationNodeId, setDestinationNodeId] = useState<string>(activeService.destinationNodeId);

  // When a service is picked, automatically determine and set the required department and destination node
  const handleServiceSelect = (service: ServiceMapping) => {
    setSelectedServiceId(service.id);
    setDepartment(service.department);
    setDestinationNodeId(service.destinationNodeId);
  };

  const handleGenerateNewId = () => {
    setPatientId(`MED-${Math.floor(10000 + Math.random() * 90000)}`);
  };

  // Get department simulated crowd metrics
  const targetCrowdData = CROWD_DEPARTMENTS.find(
    (d) => d.department.toLowerCase() === department.toLowerCase()
  ) || {
    name: department,
    crowdLevel: 'Moderate' as const,
    waitTimeMin: 10,
    queueCount: 6,
    aiOptimalTime: 'Available shortly',
    statusColor: '#06b6d4',
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return;

    const tokenNum = `TK-${Math.floor(100 + Math.random() * 900)}`;

    const newPatient: Patient = {
      id: patientId,
      name: name.trim(),
      age: Number(age) || 30,
      gender,
      patientType,
      department,
      destinationNodeId,
      requiredServices: [activeService.name],
      registrationTime: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
      tokenNumber: tokenNum,
      isRegistered: true,
    };

    onRegister(newPatient);
  };

  return (
    <div className="space-y-6">
      {/* 1. Header & Digital Check-in Crowd Reduction Impact Banner */}
      <div className="rounded-2xl border border-[#1e293b] bg-[#0a0f17]/90 backdrop-blur-xl p-5 sm:p-6 shadow-[0_8px_30px_rgba(0,0,0,0.4)]">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-[#1e293b]">
          <div className="flex items-center gap-3.5">
            <div className="p-3 rounded-2xl bg-cyan-500/10 text-cyan-400 border border-cyan-500/30 shadow-[0_0_15px_rgba(6,182,212,0.2)]">
              <UserCheck className="w-6 h-6" />
            </div>
            <div>
              <h2 className="text-base sm:text-lg font-black text-white">
                Digital Patient Check-In & Entry Gateway
              </h2>
              <p className="text-xs text-slate-400 mt-0.5 font-medium">
                Establish patient profile, assign destination, and bypass counter queues
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <span className="text-[10px] px-2.5 py-1 rounded-full bg-emerald-500/10 text-emerald-400 font-mono font-bold border border-emerald-500/30 shadow-[0_0_10px_rgba(16,185,129,0.15)] flex items-center gap-1.5">
              <ShieldCheck className="w-3.5 h-3.5" />
              <span>Digital Session</span>
            </span>
          </div>
        </div>

        {/* Core Concept Banner: Crowd Reduction Explanation */}
        <div className="mt-4 p-4 rounded-xl bg-gradient-to-r from-cyan-950/40 via-teal-950/30 to-[#0a0f17] border border-cyan-500/40 shadow-[0_0_20px_rgba(6,182,212,0.1)]">
          <div className="flex items-start gap-3">
            <div className="p-2 rounded-lg bg-cyan-500/20 text-cyan-300 flex-shrink-0 mt-0.5">
              <Users className="w-4 h-4" />
            </div>
            <div className="space-y-1">
              <p className="text-xs font-bold text-cyan-300">
                Digital check-in helps reduce unnecessary crowding at hospital registration counters.
              </p>
              <p className="text-[11px] text-slate-300 leading-relaxed">
                By scanning the entrance QR code and checking in directly on your device, you receive your department queue token and direct 3D navigation route without waiting in crowded physical lobby lines.
              </p>
            </div>
          </div>
        </div>

        {/* Mandatory Transparency Notice */}
        <div className="mt-3 px-3.5 py-2 rounded-xl bg-amber-950/30 border border-amber-800/50 text-[11px] text-amber-200/90 flex items-center gap-2">
          <Sparkles className="w-3.5 h-3.5 text-amber-400 flex-shrink-0" />
          <span>
            <strong className="text-amber-300 font-bold">AI/ML Demonstration using simulated hospital data.</strong> Department queues and wait times reflect simulated operational telemetry.
          </span>
        </div>
      </div>

      {/* 2. Main Check-In Form */}
      <form onSubmit={handleSubmit} className="space-y-6">
        {/* Patient Identification Card */}
        <div className="rounded-2xl border border-[#1e293b] bg-[#0a0f17]/90 backdrop-blur-xl p-5 sm:p-6 shadow-[0_8px_30px_rgba(0,0,0,0.4)]">
          <h3 className="text-xs font-bold text-cyan-400 uppercase tracking-wider mb-4 flex items-center gap-2">
            <User className="w-4 h-4" />
            <span>1. Patient Identification</span>
          </h3>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {/* Patient Name */}
            <div>
              <label className="block text-xs font-semibold text-slate-300 mb-1.5">
                Patient Full Name *
              </label>
              <div className="relative">
                <User className="absolute left-3 top-2.5 w-4 h-4 text-slate-500" />
                <input
                  type="text"
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="Enter patient's full name"
                  className="w-full pl-9 pr-3 py-2.5 rounded-xl bg-[#030508] border border-[#1e293b] text-white text-xs placeholder:text-slate-600 focus:outline-none focus:border-cyan-500 transition-colors"
                />
              </div>
            </div>

            {/* Patient ID with Random Generator */}
            <div>
              <div className="flex items-center justify-between mb-1.5">
                <label className="text-xs font-semibold text-slate-300">
                  Patient ID *
                </label>
                <button
                  type="button"
                  onClick={handleGenerateNewId}
                  className="text-[10px] text-cyan-400 hover:text-cyan-300 flex items-center gap-1 font-mono transition-colors"
                >
                  <RefreshCw className="w-3 h-3" />
                  <span>Generate New</span>
                </button>
              </div>
              <div className="relative">
                <Hash className="absolute left-3 top-2.5 w-4 h-4 text-slate-500" />
                <input
                  type="text"
                  required
                  value={patientId}
                  onChange={(e) => setPatientId(e.target.value)}
                  className="w-full pl-9 pr-3 py-2.5 rounded-xl bg-[#030508] border border-[#1e293b] text-cyan-300 font-mono text-xs focus:outline-none focus:border-cyan-500"
                />
              </div>
            </div>

            {/* New / Existing Patient Selector */}
            <div>
              <label className="block text-xs font-semibold text-slate-300 mb-1.5">
                Patient Type *
              </label>
              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => setPatientType('New Patient')}
                  className={`py-2 rounded-xl text-xs font-bold transition-all border ${
                    patientType === 'New Patient'
                      ? 'bg-cyan-500/20 border-cyan-500/80 text-cyan-300 shadow-[0_0_12px_rgba(6,182,212,0.2)]'
                      : 'bg-[#030508] border-[#1e293b] text-slate-400 hover:text-slate-200'
                  }`}
                >
                  New Patient
                </button>
                <button
                  type="button"
                  onClick={() => setPatientType('Existing Patient')}
                  className={`py-2 rounded-xl text-xs font-bold transition-all border ${
                    patientType === 'Existing Patient'
                      ? 'bg-cyan-500/20 border-cyan-500/80 text-cyan-300 shadow-[0_0_12px_rgba(6,182,212,0.2)]'
                      : 'bg-[#030508] border-[#1e293b] text-slate-400 hover:text-slate-200'
                  }`}
                >
                  Existing Patient
                </button>
              </div>
            </div>

            {/* Age & Gender */}
            <div className="grid grid-cols-2 gap-2">
              <div>
                <label className="block text-xs font-semibold text-slate-300 mb-1.5">Age</label>
                <input
                  type="number"
                  min="1"
                  max="120"
                  placeholder="e.g. 35"
                  value={age}
                  onChange={(e) => setAge(e.target.value)}
                  className="w-full px-3 py-2.5 rounded-xl bg-[#030508] border border-[#1e293b] text-white text-xs placeholder:text-slate-600 focus:outline-none focus:border-cyan-500"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-300 mb-1.5">Gender</label>
                <select
                  value={gender}
                  onChange={(e) => setGender(e.target.value as any)}
                  className="w-full px-2 py-2.5 rounded-xl bg-[#030508] border border-[#1e293b] text-white text-xs focus:outline-none focus:border-cyan-500"
                >
                  <option value="Male">Male</option>
                  <option value="Female">Female</option>
                  <option value="Other">Other</option>
                </select>
              </div>
            </div>
          </div>
        </div>

        {/* 2. Required Clinical Service Selector (Auto-Determines Department & Destination) */}
        <div className="rounded-2xl border border-[#1e293b] bg-[#0a0f17]/90 backdrop-blur-xl p-5 sm:p-6 shadow-[0_8px_30px_rgba(0,0,0,0.4)]">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 mb-4">
            <h3 className="text-xs font-bold text-cyan-400 uppercase tracking-wider flex items-center gap-2">
              <Stethoscope className="w-4 h-4" />
              <span>2. Select Required Service (Auto-Maps Department & Route)</span>
            </h3>
            <span className="text-[11px] text-slate-400">
              Department determined automatically from service
            </span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
            {CLINICAL_SERVICES.map((service) => {
              const isSelected = selectedServiceId === service.id;
              return (
                <button
                  key={service.id}
                  type="button"
                  onClick={() => handleServiceSelect(service)}
                  className={`p-3.5 rounded-xl text-left border transition-all flex flex-col justify-between gap-2 relative ${
                    isSelected
                      ? 'bg-gradient-to-br from-cyan-950/60 to-[#0a0f17] border-cyan-400/80 shadow-[0_0_20px_rgba(6,182,212,0.25)] ring-1 ring-cyan-400/50'
                      : 'bg-[#030508]/80 border-[#1e293b] hover:border-slate-700 text-slate-400 hover:text-slate-200'
                  }`}
                >
                  <div>
                    <div className="flex items-center justify-between mb-1.5">
                      <span
                        className={`text-xs font-bold ${
                          isSelected ? 'text-white' : 'text-slate-200'
                        }`}
                      >
                        {service.name}
                      </span>
                      {isSelected && (
                        <CheckCircle2 className="w-4 h-4 text-cyan-400 flex-shrink-0" />
                      )}
                    </div>
                    <p className="text-[11px] text-slate-400 leading-snug line-clamp-2">
                      {service.description}
                    </p>
                  </div>

                  <div className="pt-2 border-t border-[#1e293b]/70 flex items-center justify-between text-[10px]">
                    <span className="font-mono text-cyan-300 font-semibold">
                      {service.department}
                    </span>
                    <span className="text-emerald-400 font-medium">Direct Route</span>
                  </div>
                </button>
              );
            })}
          </div>

          {/* Department & Destination Confirmation Row */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 mt-5 pt-4 border-t border-[#1e293b]">
            <div>
              <label className="block text-xs font-semibold text-slate-300 mb-1">
                Assigned Visiting Department
              </label>
              <div className="relative">
                <Building2 className="absolute left-3 top-2.5 w-4 h-4 text-slate-500" />
                <select
                  value={department}
                  onChange={(e) => setDepartment(e.target.value as DepartmentType)}
                  className="w-full pl-9 pr-3 py-2 rounded-xl bg-[#030508] border border-[#1e293b] text-white text-xs focus:outline-none focus:border-cyan-500 font-medium"
                >
                  <option value="Pathology">Diagnostic Pathology Lab (Blood Test)</option>
                  <option value="Radiology">Radiology & X-Ray Center</option>
                  <option value="Outpatient OPD">Outpatient OPD Consultation</option>
                  <option value="Cardiology">Cardiology & Heart Clinic</option>
                  <option value="Pharmacy">Pharmacy & Billing Dispensary</option>
                  <option value="Physiotherapy">Physiotherapy & Rehabilitation</option>
                  <option value="Inpatient Ward">General Inpatient Wards</option>
                  <option value="Emergency">Emergency / Trauma Bay</option>
                </select>
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-300 mb-1">
                Primary Indoor Destination Node
              </label>
              <div className="relative">
                <MapPin className="absolute left-3 top-2.5 w-4 h-4 text-emerald-400" />
                <select
                  value={destinationNodeId}
                  onChange={(e) => setDestinationNodeId(e.target.value)}
                  className="w-full pl-9 pr-3 py-2 rounded-xl bg-[#030508] border border-cyan-500/60 text-white font-medium text-xs focus:outline-none focus:border-cyan-400"
                >
                  {HOSPITAL_NODES.filter((n) => n.type !== 'intersection').map((node) => (
                    <option key={node.id} value={node.id} className="bg-[#0a0f17]">
                      {node.name} — {node.department} (Code: {node.code})
                    </option>
                  ))}
                </select>
              </div>
            </div>
          </div>
        </div>

        {/* 3. Real-Time Crowd Telemetry & Queue Status Box */}
        <div className="rounded-2xl border border-cyan-500/40 bg-cyan-950/20 backdrop-blur-xl p-5 shadow-[0_0_25px_rgba(6,182,212,0.15)]">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div>
              <div className="flex items-center gap-2">
                <span className="px-2.5 py-0.5 rounded-full bg-cyan-500/20 text-cyan-300 text-[10px] font-mono font-bold border border-cyan-500/30">
                  REAL-TIME DEPARTMENT STATUS
                </span>
                <span className="text-[10px] text-slate-400">
                  AI/ML Demonstration using simulated hospital data
                </span>
              </div>
              <h4 className="text-sm font-bold text-white mt-1">
                {targetCrowdData.name} Telemetry Preview
              </h4>
            </div>

            {/* Quick Metrics Pills */}
            <div className="flex flex-wrap items-center gap-2.5">
              <div className="px-3 py-1.5 rounded-xl bg-[#030508]/80 border border-[#1e293b] text-xs">
                <span className="text-slate-400 text-[10px] block">Crowd Level</span>
                <span
                  className={`font-black text-xs ${
                    targetCrowdData.crowdLevel === 'High'
                      ? 'text-rose-400'
                      : targetCrowdData.crowdLevel === 'Moderate'
                      ? 'text-amber-400'
                      : 'text-emerald-400'
                  }`}
                >
                  ● {targetCrowdData.crowdLevel} Congestion
                </span>
              </div>

              <div className="px-3 py-1.5 rounded-xl bg-[#030508]/80 border border-[#1e293b] text-xs">
                <span className="text-slate-400 text-[10px] block">Estimated Wait</span>
                <span className="font-black text-white text-xs flex items-center gap-1">
                  <Clock className="w-3 h-3 text-cyan-400" />
                  ~{targetCrowdData.waitTimeMin} mins
                </span>
              </div>

              <div className="px-3 py-1.5 rounded-xl bg-[#030508]/80 border border-[#1e293b] text-xs">
                <span className="text-slate-400 text-[10px] block">Queue Status</span>
                <span className="font-mono font-bold text-cyan-300 text-xs">
                  {targetCrowdData.queueCount} patients in line
                </span>
              </div>
            </div>
          </div>
        </div>

        {/* Submit & Start Navigation Button */}
        <div className="flex flex-col sm:flex-row items-center justify-between gap-4 pt-2">
          <p className="text-xs text-slate-400">
            Initial location will be fixed at <span className="text-white font-bold">Main Entrance</span>.
          </p>

          <button
            type="submit"
            id="btn-register-and-navigate"
            className="w-full sm:w-auto px-7 py-3 rounded-xl bg-gradient-to-r from-cyan-500 via-teal-400 to-emerald-400 hover:from-cyan-400 hover:to-emerald-300 text-slate-950 font-black text-xs sm:text-sm shadow-[0_0_25px_rgba(6,182,212,0.4)] flex items-center justify-center gap-2 transition-all active:scale-98"
          >
            <span>Confirm Digital Check-In & Launch 3D Route</span>
            <ArrowRight className="w-4 h-4" />
          </button>
        </div>
      </form>
    </div>
  );
};
