import { useState, useEffect } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import RestTimer from '../components/RestTimer';
import { API_BASE } from '../lib/api';
import type { Exercise } from '../types';


interface LocalSet {
  reps: string;
  weight: string;
}

interface LocalExercise {
  exerciseId: string;
  name: string;
  equipment: string | null;
  primaryMuscles: string[];
  sets: LocalSet[];
  previousSets: LocalSet[];
}

export default function ActiveWorkout() {
  const [workoutName, setWorkoutName] = useState('');
  const [started, setStarted] = useState(false);
  const [exercises, setExercises] = useState<LocalExercise[]>([]);
  const [setInputs, setSetInputs] = useState<Record<number, { reps: string; weight: string }>>({});
  const [showTimer, setShowTimer] = useState(false);
  const [showPicker, setShowPicker] = useState(false);
  const [pickerSearch, setPickerSearch] = useState('');
  const [pickerResults, setPickerResults] = useState<Exercise[]>([]);
  const [unit, setUnit] = useState<'kg' | 'lbs'>(() => (localStorage.getItem('weightUnit') as 'kg' | 'lbs') || 'kg');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('')
  const { token } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();

  useEffect(() => {
  if (pickerSearch.length < 2) { setPickerResults([]); return; }
  const timeout = setTimeout(async () => {
    try {
      const res = await fetch(`${API_BASE}/api/exercises?search=${pickerSearch}&limit=8`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      if (!res.ok) throw new Error('Failed to search exercises');
      const data = await res.json();
      setPickerResults(data.exercises || []);
    } catch {
      setPickerResults([]);
    }
  }, 300);
  return () => clearTimeout(timeout);
}, [pickerSearch]);
  
  useEffect(() => {
  const template = location.state?.template;
  if (!template) return;
  setWorkoutName(template.name);
  setExercises(
    template.exercises.map((ex: any) => ({
      exerciseId: ex.exerciseId,
      name: ex.exercise.name,
      equipment: ex.exercise.equipment,
      primaryMuscles: ex.exercise.primaryMuscles,
      sets: [],
      previousSets: ex.sets.map((s: any) => ({
        reps: s.reps?.toString() || '',
        weight: s.weight?.toString() || '',
      })),
    }))
  );
  setStarted(true);
}, []);

function addExercise(exercise: Exercise) {
  setExercises(prev => [...prev, {
    exerciseId: exercise.id,
    name: exercise.name,
    equipment: exercise.equipment,
    primaryMuscles: exercise.primaryMuscles,
    sets: [],
    previousSets: [],
  }]);
  setShowPicker(false);
  setPickerSearch('');
  setPickerResults([]);
}

  function logSet(exerciseIndex: number) {
    const input = setInputs[exerciseIndex] || { reps: '', weight: '' };
    if (!input.reps && !input.weight) return;

    setExercises(prev => prev.map((ex, idx) =>
      idx === exerciseIndex
        ? { ...ex, sets: [...ex.sets, { reps: input.reps, weight: input.weight }] }
        : ex
    ));
    setSetInputs(prev => ({ ...prev, [exerciseIndex]: { reps: '', weight: '' } }));
    setShowTimer(true);
  }

  function removeSet(exerciseIndex: number, setIndex: number) {
  setExercises(prev => prev.map((ex, idx) =>
    idx === exerciseIndex
      ? { ...ex, sets: ex.sets.filter((_, i) => i !== setIndex) }
      : ex
  ));
}

function removeExercise(exerciseIndex: number) {
  setExercises(prev => prev.filter((_, idx) => idx !== exerciseIndex));
}

  async function finishWorkout() {
  if (exercises.length === 0) return;
  setSaving(true);
  setError('');
  try {
    const name = workoutName.trim() || `Workout ${new Date().toLocaleDateString()}`;
    const res = await fetch(`${API_BASE}/api/workouts/save`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
      body: JSON.stringify({
        name,
        exercises: exercises.map(ex => ({
          exerciseId: ex.exerciseId,
          sets: ex.sets.map(set => ({
            reps: set.reps || null,
            weight: set.weight || null,
          })),
        })),
      }),
    });
    if (!res.ok) throw new Error('Failed to save workout — please try again');
    navigate('/workout-log');
  } catch (err: any) {
    setError(err.message || 'Something went wrong saving your workout');
    setSaving(false);
  }
}

  if (!started) {
    return (
      <div className="min-h-screen bg-[#0f172a] flex items-center justify-center px-4">
        <div className="bg-[#1e293b] border border-[#334155] rounded-xl p-8 w-full max-w-sm text-center">
          <h1 className="text-2xl font-bold text-white mb-2">Start a Workout</h1>
          <p className="text-[#94a3b8] text-sm mb-6">Name your session or leave blank for a default name</p>
          <input
            type="text"
            value={workoutName}
            onChange={e => setWorkoutName(e.target.value)}
            placeholder="e.g. Push Day, Leg Day..."
            className="w-full bg-[#0f172a] border border-[#334155] rounded-lg px-3 py-2 text-sm text-white placeholder-[#94a3b8] focus:outline-none focus:border-[#10b981] mb-4"
            onKeyDown={e => e.key === 'Enter' && setStarted(true)}
          />
          <button onClick={() => setStarted(true)}
            className="w-full bg-[#10b981] text-white rounded-lg py-2.5 text-sm font-medium hover:bg-[#059669] transition-colors">
            Start Workout
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-2xl mx-auto px-6 py-8">
      {error && (
    <div className="text-red-400 text-sm bg-red-400/10 border border-red-400/30 rounded-lg px-4 py-3 mb-4">
    {error}
    </div>
    )}
      <div className="flex justify-between items-start mb-6">
        <div>
         <h1 className="text-2xl font-bold text-white">
            {workoutName.trim() || 'New Workout'}
         </h1>
         <p className="text-[#94a3b8] text-sm mt-1">
      {exercises.length} exercise{exercises.length !== 1 ? 's' : ''}
        </p>
       </div>
       <div className="flex items-center gap-3">
      <div className="flex rounded-lg border border-[#334155] overflow-hidden text-sm">
        <button
         onClick={() => { setUnit('kg'); localStorage.setItem('weightUnit', 'kg'); }}
         className={`px-3 py-1.5 transition-colors ${unit === 'kg' ? 'bg-[#10b981] text-white' : 'text-[#94a3b8] hover:text-white'}`}
         >
         kg
        </button>
        <button
        onClick={() => { setUnit('lbs'); localStorage.setItem('weightUnit', 'lbs'); }}
        className={`px-3 py-1.5 transition-colors ${unit === 'lbs' ? 'bg-[#10b981] text-white' : 'text-[#94a3b8] hover:text-white'}`}
         >
        lbs
        </button>
       </div>
        <button onClick={finishWorkout} disabled={saving || exercises.length === 0}
         className="bg-[#10b981] text-white px-4 py-2 rounded-lg text-sm font-medium hover:bg-[#059669] transition-colors disabled:opacity-50">
        {saving ? 'Saving...' : 'Finish Workout'}
         </button>
        </div>
      </div>
      <div className="space-y-4 mb-6">
        {exercises.map((entry, exerciseIndex) => (
          <div key={exerciseIndex} className="bg-[#1e293b] border border-[#334155] rounded-xl p-5">
            <div className="flex justify-between items-start mb-4">
            <div>
              <h3 className="text-white font-medium">{entry.name}</h3>
               <p className="text-[#94a3b8] text-xs mt-0.5">
                {entry.equipment || 'Bodyweight'} · {entry.primaryMuscles.join(', ')}
              </p>
            </div>
            <div className="flex items-center gap-3">
            <span className="text-xs text-[#94a3b8]">{entry.sets.length} sets</span>
            <button
               onClick={() => removeExercise(exerciseIndex)}
              className="text-[#64748b] hover:text-red-400 transition-colors text-lg leading-none"
               title="Remove exercise"
              >
              ×
          </button>
         </div>
      </div>

            {entry.previousSets.length > 0 && (
              <div className="mb-3 pb-3 border-b border-[#334155]">
                <p className="text-xs text-[#64748b] mb-1.5 font-medium">Previous</p>
               <div className="grid grid-cols-4 text-xs text-[#64748b] mb-1 px-1">
                <span>Set</span><span>Reps</span><span>Weight</span><span></span>
              </div>
               {entry.previousSets.map((set, idx) => (
                 <div key={idx} className="grid grid-cols-4 text-xs text-[#64748b] bg-black/10 rounded px-1 py-1.5 mb-0.5">
                   <span>{idx + 1}</span>
                   <span>{set.reps || '—'}</span>
                  <span>{set.weight ? `${set.weight} ${unit}` : '—'}</span>
                  <span></span>
                 </div>
              ))}
              </div>
             )}

            {entry.sets.length > 0 && (
              <div className="mb-4">
                <div className="grid grid-cols-4 text-xs text-[#64748b] mb-1 px-1">
                  <span>Set</span><span>Reps</span><span>Weight</span><span></span>
                </div>
                {entry.sets.map((set, setIdx) => (
                  <div key={setIdx} className="grid grid-cols-3 text-sm text-[#94a3b8] bg-black/20 rounded px-1 py-1.5 mb-1 items-center">
                    <span className="text-white font-medium">{setIdx + 1}</span>
                    <span>{set.reps || '—'}</span>
                    <span>{set.weight ? `${set.weight} ${unit}` : '—'}</span>
                    <button
                      onClick={() => removeSet(exerciseIndex, setIdx)}
                      className="text-[#64748b] hover:text-red-400 transition-colors text-base leading-none justify-self-end pr-1"
                      title="Remove set"
                     >
                      ×
                    </button>
                  </div>
                ))}
              </div>
            )}

            <div className="flex gap-2">
              <input
                type="number"
                placeholder="Reps"
                value={setInputs[exerciseIndex]?.reps || ''}
                onChange={e => setSetInputs(prev => ({
                  ...prev,
                  [exerciseIndex]: { ...prev[exerciseIndex], reps: e.target.value }
                }))}
                className="flex-1 bg-[#0f172a] border border-[#334155] rounded-lg px-3 py-2 text-sm text-white placeholder-[#64748b] focus:outline-none focus:border-[#10b981]"
              />
              <input
                type="number"
               placeholder={unit}
               value={setInputs[exerciseIndex]?.weight || ''}
               onChange={e => setSetInputs(prev => ({
              ...prev,
               [exerciseIndex]: { ...prev[exerciseIndex], weight: e.target.value }
                }))}
               className="flex-1 bg-[#0f172a] border border-[#334155] rounded-lg px-3 py-2 text-sm text-white placeholder-[#64748b] focus:outline-none focus:border-[#10b981]"
              />
              <button onClick={() => logSet(exerciseIndex)}
                className="bg-[#10b981] text-white px-4 py-2 rounded-lg text-sm font-medium hover:bg-[#059669] transition-colors">
                + Set
              </button>
            </div>
          </div>
        ))}
      </div>

      <button onClick={() => setShowPicker(true)}
        className="w-full border border-dashed border-[#334155] text-[#94a3b8] hover:border-[#10b981] hover:text-[#10b981] rounded-xl py-4 text-sm transition-colors">
        + Add Exercise
      </button>

      {showTimer && <RestTimer onClose={() => setShowTimer(false)} />}

      {showPicker && (
        <div className="fixed inset-0 bg-black/60 flex items-end justify-center z-40 p-4"
          onClick={e => { if (e.target === e.currentTarget) setShowPicker(false); }}>
          <div className="bg-[#1e293b] border border-[#334155] rounded-xl w-full max-w-lg p-5 max-h-[70vh] flex flex-col">
            <div className="flex justify-between items-center mb-4">
              <h3 className="text-white font-medium">Add Exercise</h3>
              <button onClick={() => setShowPicker(false)} className="text-[#94a3b8] hover:text-white text-xl">×</button>
            </div>
            <input
              type="text"
              placeholder="Search exercises..."
              value={pickerSearch}
              onChange={e => setPickerSearch(e.target.value)}
              autoFocus
              className="bg-[#0f172a] border border-[#334155] rounded-lg px-3 py-2 text-sm text-white placeholder-[#94a3b8] focus:outline-none focus:border-[#10b981] mb-3"
            />
            <div className="overflow-y-auto space-y-2">
              {pickerSearch.length < 2 && (
                <p className="text-[#64748b] text-sm text-center py-4">Type at least 2 characters to search</p>
              )}
              {pickerResults.map(ex => (
                <button key={ex.id} onClick={() => addExercise(ex)}
                  className="w-full text-left bg-[#0f172a] hover:bg-[#334155] border border-[#334155] rounded-lg px-4 py-3 transition-colors">
                  <p className="text-white text-sm font-medium">{ex.name}</p>
                  <p className="text-[#94a3b8] text-xs mt-0.5">
                    {ex.equipment || 'Bodyweight'} · {ex.primaryMuscles.join(', ')}
                  </p>
                </button>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}