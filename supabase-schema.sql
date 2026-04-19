import { useEffect, useState, useCallback } from 'react'
import { supabase } from '../lib/supabase'

function useRT(table, queryFn, deps = []) {
  const [data, setData]       = useState([])
  const [loading, setLoading] = useState(true)

  const fetch = useCallback(async () => {
    setLoading(true)
    const { data: rows } = await queryFn()
    setData(rows || [])
    setLoading(false)
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, deps)

  useEffect(() => {
    fetch()
    const ch = supabase.channel(`rt-${table}-${Math.random()}`)
      .on('postgres_changes', { event: '*', schema: 'public', table }, fetch)
      .subscribe()
    return () => supabase.removeChannel(ch)
  }, [fetch, table])

  return { data, loading, refetch: fetch }
}

export function useLogs(filters = {}) {
  return useRT('log_entries', async () => {
    let q = supabase.from('log_entries').select('*').order('created_at', { ascending: false })
    if (filters.section)    q = q.eq('section', filters.section)
    if (filters.type)       q = q.eq('entry_type', filters.type)
    if (filters.unresolved) q = q.eq('resolved', false).neq('entry_type', 'Positive')
    if (filters.limit)      q = q.limit(filters.limit)
    return q
  }, [JSON.stringify(filters)])
}

export function useMapPins(filters = {}) {
  return useRT('map_pins', async () => {
    let q = supabase.from('map_pins').select('*').order('created_at', { ascending: false })
    if (filters.date)    q = q.eq('shift_date', filters.date)
    if (filters.section) q = q.eq('section', filters.section)
    if (filters.type)    q = q.eq('pin_type', filters.type)
    return q
  }, [JSON.stringify(filters)])
}

export function useFodWalks(limit = 20) {
  return useRT('fod_walks', () =>
    supabase.from('fod_walks').select('*').order('created_at', { ascending: false }).limit(limit), [limit])
}

export function useNightReports(limit = 30) {
  return useRT('night_reports', () =>
    supabase.from('night_reports').select('*').order('created_at', { ascending: false }).limit(limit), [limit])
}

export function useStats() {
  const [stats, setStats] = useState({ total:0, fod:0, positives:0, open:0, reports:0, pins:0 })
  const [loading, setLoading] = useState(true)

  const fetch = useCallback(async () => {
    const [logs, open, fod, pos, reports, pins] = await Promise.all([
      supabase.from('log_entries').select('id', { count:'exact', head:true }),
      supabase.from('log_entries').select('id', { count:'exact', head:true }).eq('resolved',false).neq('entry_type','Positive'),
      supabase.from('log_entries').select('id', { count:'exact', head:true }).eq('entry_type','FOD')
        .gte('created_at', new Date(Date.now()-7*864e5).toISOString()),
      supabase.from('log_entries').select('id', { count:'exact', head:true }).eq('entry_type','Positive'),
      supabase.from('night_reports').select('id', { count:'exact', head:true }),
      supabase.from('map_pins').select('id', { count:'exact', head:true }).eq('resolved',false),
    ])
    setStats({ total:logs.count||0, open:open.count||0, fod:fod.count||0, positives:pos.count||0, reports:reports.count||0, pins:pins.count||0 })
    setLoading(false)
  }, [])

  useEffect(() => {
    fetch()
    const ch = supabase.channel('rt-stats')
      .on('postgres_changes', { event:'*', schema:'public', table:'log_entries' }, fetch)
      .on('postgres_changes', { event:'*', schema:'public', table:'map_pins' }, fetch)
      .on('postgres_changes', { event:'*', schema:'public', table:'night_reports' }, fetch)
      .subscribe()
    return () => supabase.removeChannel(ch)
  }, [fetch])

  return { stats, loading }
}

export function useMetrics() {
  const [metrics, setMetrics] = useState({ fodByWeek:[], incidentTrends:[], sectionHealth:[], fodBySection:[] })
  const [loading, setLoading] = useState(true)

  const fetch = useCallback(async () => {
    const [fodTrend, incidents, health, fodSec] = await Promise.all([
      supabase.from('fod_weekly_trend').select('*'),
      supabase.from('incident_trends').select('*').limit(40),
      supabase.from('section_health').select('*'),
      supabase.from('fod_by_section_week').select('*').limit(32),
    ])
    setMetrics({
      fodByWeek:     fodTrend.data  || [],
      incidentTrends:incidents.data || [],
      sectionHealth: health.data    || [],
      fodBySection:  fodSec.data    || [],
    })
    setLoading(false)
  }, [])

  useEffect(() => {
    fetch()
    const ch = supabase.channel('rt-metrics')
      .on('postgres_changes', { event:'*', schema:'public', table:'log_entries' }, fetch)
      .subscribe()
    return () => supabase.removeChannel(ch)
  }, [fetch])

  return { metrics, loading }
}
