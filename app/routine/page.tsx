'use client'
import PaidGate from '@/components/auth/PaidGate'
import { useMemo, useState } from 'react'
import MemberShell from '@/components/member/MemberShell'
import Button from '@/components/ui/Button'
import SaveNote from '@/components/member/SaveNote'
import { useDays, useNow } from '@/lib/member/hooks'
import { routineOf, saveRoutine } from '@/lib/member/store'
import { storage, generateId } from '@/lib/storage'
import { getDefaultMorningRoutine, getDefaultEveningRoutine } from '@/lib/scrollEngine'
import type { Routine, RoutineItem } from '@/lib/types'

function RoutinePage() {
  const [newItem, setNewItem] = useState({ morning: '', evening: '' })
  const [tab, setTab] = useState<'morning' | 'evening'>('morning')
  const { today } = useNow()

  const days = useDays()
  const [u] = useState(() => storage.getUser()!)
  // Today's list, else the member's most recent one with the ticks cleared,
  // so rituals they added or removed carry on.
  const routine: Routine = useMemo(() => {
    const saved = routineOf(today, days[today])
    if (saved) return saved
    const last = Object.keys(days).filter(d => d < today && days[d].routine).sort().pop()
    const from = last ? days[last].routine : null
    const fresh = (items: RoutineItem[]) => items.map(i => ({ ...i, completed: false }))
    return {
      userId: u.id, date: today,
      morning: from ? fresh(from.morning) : getDefaultMorningRoutine(u.lifePathNumber),
      evening: from ? fresh(from.evening) : getDefaultEveningRoutine(u.lifePathNumber),
      morningCompleted: false, eveningCompleted: false,
    }
  }, [days, today, u])

  const toggleItem = (type: 'morning' | 'evening', id: string) => {
    const updated = {
      ...routine,
      [type]: routine[type].map(item => item.id === id ? { ...item, completed: !item.completed } : item),
    }
    saveRoutine(updated)
  }

  const addItem = (type: 'morning' | 'evening') => {
    if (!newItem[type].trim()) return
    const item: RoutineItem = { id: generateId(), label: newItem[type], completed: false, order: routine[type].length }
    const updated = { ...routine, [type]: [...routine[type], item] }
    saveRoutine(updated)
    setNewItem(n => ({ ...n, [type]: '' }))
  }

  const removeItem = (type: 'morning' | 'evening', id: string) => {
    const updated = { ...routine, [type]: routine[type].filter(i => i.id !== id) }
    saveRoutine(updated)
  }

  const items = routine[tab]
  const completed = items.filter(i => i.completed).length
  const progress = items.length > 0 ? Math.round((completed / items.length) * 100) : 0

  return (
    <MemberShell>
        <div className="max-w-2xl mx-auto px-6 py-12">
          <div className="mb-8">
            <h1 className="m-h2">Daily rituals</h1>
            <SaveNote className="mt-2 text-sm text-scroll-bone-dim" />
          </div>

          {/* Tabs */}
          <div className="flex gap-2 mb-8">
            {(['morning', 'evening'] as const).map(t => (
              <button key={t} onClick={() => setTab(t)}
                className={`px-6 py-2 rounded-lg text-sm capitalize transition-all ${
                  tab === t ? 'bg-scroll-gold text-scroll-black font-semibold' : 'scroll-card text-scroll-bone-dim hover:text-scroll-bone'
                }`}>
                {t} {t === 'morning' && routine.morningCompleted ? '✓' : ''}{t === 'evening' && routine.eveningCompleted ? '✓' : ''}
              </button>
            ))}
          </div>

          {/* Progress */}
          <div className="mb-6">
            <div className="flex justify-between text-xs text-scroll-bone-dim mb-2">
              <span>{completed} of {items.length} complete</span>
              <span>{progress}%</span>
            </div>
            <div className="h-1 bg-scroll-border rounded-full">
              <div className="h-1 bg-scroll-gold rounded-full transition-all" style={{ width: `${progress}%` }} />
            </div>
          </div>

          {/* Items */}
          <div className="space-y-3 mb-6">
            {items.map(item => (
              <div key={item.id} className="flex items-center gap-3 scroll-card p-4">
                <button onClick={() => toggleItem(tab, item.id)} role="checkbox" aria-checked={item.completed} aria-label={item.label}
                  className={`w-6 h-6 rounded border-2 flex items-center justify-center flex-shrink-0 transition-all ${
                    item.completed ? 'bg-scroll-gold border-scroll-gold text-scroll-black text-xs' : 'border-scroll-border'
                  }`}>
                  {item.completed && '✓'}
                </button>
                <span className={`flex-1 text-sm ${item.completed ? 'line-through text-scroll-bone-dim/40' : 'text-scroll-bone-dim'}`}>
                  {item.label}
                </span>
                <button onClick={() => removeItem(tab, item.id)} aria-label={`Remove ${item.label}`}
                  className="text-scroll-bone-dim/30 hover:text-red-400 text-xs transition-colors">✕</button>
              </div>
            ))}
          </div>

          {/* Add Item */}
          <div className="flex gap-3">
            <input
              className="flex-1 bg-scroll-card border border-scroll-border rounded-lg px-4 py-3 text-scroll-bone text-sm outline-none focus:border-scroll-gold"
              placeholder={`Add ${tab} routine item...`}
              value={newItem[tab]}
              onChange={e => setNewItem(n => ({ ...n, [tab]: e.target.value }))}
              onKeyDown={e => e.key === 'Enter' && addItem(tab)}
            />
            <Button variant="ghost" onClick={() => addItem(tab)}>Add</Button>
          </div>

          {progress === 100 && (
            <div className="mt-8 scroll-card-gold p-6 text-center animate-fade-in">
              <p className="text-scroll-gold font-serif text-lg">✦ {tab === 'morning' ? 'Morning' : 'Evening'} ritual complete.</p>
              <p className="text-scroll-bone-dim text-sm mt-2">This compounds. Every day.</p>
            </div>
          )}
        </div>
    </MemberShell>
  )
}

export default function RoutinePageGated() {
  return <PaidGate need="membership"><RoutinePage /></PaidGate>
}
