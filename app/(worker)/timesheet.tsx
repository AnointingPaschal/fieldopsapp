import { useEffect, useState, useCallback } from 'react';
import { View, Text, ScrollView, TouchableOpacity, RefreshControl } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { ChevronLeft, ChevronRight, ChevronDown, Clock } from 'lucide-react-native';
import { fetchCurrentUser, fetchTimesheetWeek, fetchTodayEntry, clockIn, clockOut } from '@/lib/api';
import { Skeleton } from '@/components/ui/Skeleton';
import { C } from '@/constants/colours';

function getWeekStart(d: Date): Date {
  const day  = d.getDay();
  const diff = d.getDate() - day + (day === 0 ? -6 : 1);
  return new Date(d.getFullYear(), d.getMonth(), diff);
}

function minutesBetween(a: string | null, b: string | null): number {
  if (!a || !b) return 0;
  const [ah, am] = a.split(':').map(Number);
  const [bh, bm] = b.split(':').map(Number);
  return (bh * 60 + bm) - (ah * 60 + am);
}

function fmtTime(t: string | null) {
  if (!t) return '—';
  const [h, m] = t.split(':');
  const h12    = parseInt(h) % 12 || 12;
  return `${h12}:${m} ${parseInt(h) >= 12 ? 'PM' : 'AM'}`;
}

function fmtHrs(mins: number) {
  if (mins <= 0) return '0h';
  return `${Math.floor(mins/60)}h ${mins%60 ? `${mins%60}m` : ''}`.trim();
}

export default function TimesheetScreen() {
  const insets = useSafeAreaInsets();
  const [user,     setUser]     = useState<any>(null);
  const [entries,  setEntries]  = useState<any[]>([]);
  const [today,    setToday]    = useState<any>(null);
  const [weekStart,setWeekStart]= useState(() => getWeekStart(new Date()));
  const [loading,  setLoading]  = useState(true);
  const [refresh,  setRefresh]  = useState(false);
  const [expanded, setExpanded] = useState<string | null>(null);
  const [clocking, setClocking] = useState(false);

  const load = useCallback(async () => {
    const u = await fetchCurrentUser();
    if (!u) { setLoading(false); return; }
    setUser(u);
    const ws = weekStart.toISOString().split('T')[0];
    const [ents, td] = await Promise.all([fetchTimesheetWeek(u.id, ws), fetchTodayEntry(u.id)]);
    setEntries(ents); setToday(td); setLoading(false); setRefresh(false);
  }, [weekStart]);

  useEffect(() => { load(); }, [weekStart]);

  const prevWeek = () => { const d = new Date(weekStart); d.setDate(d.getDate()-7); setWeekStart(d); };
  const nextWeek = () => { const d = new Date(weekStart); d.setDate(d.getDate()+7); setWeekStart(d); };

  const isClockedIn = !!today?.clock_in && !today?.clock_out;

  const handleClock = async () => {
    if (!user) return;
    setClocking(true);
    if (isClockedIn) await clockOut(user.id);
    else await clockIn(user.id);
    load(); setClocking(false);
  };

  const days = Array.from({length:7}, (_,i) => {
    const d = new Date(weekStart);
    d.setDate(d.getDate() + i);
    return d;
  });

  const totalMins  = entries.reduce((s, e) => s + minutesBetween(e.clock_in, e.clock_out), 0);
  const weekEnd    = new Date(weekStart); weekEnd.setDate(weekEnd.getDate()+6);
  const isThisWeek = weekStart.toDateString() === getWeekStart(new Date()).toDateString();

  return (
    <View style={{ flex: 1, backgroundColor: C.bg }}>
      <View style={{ backgroundColor: 'white', paddingTop: insets.top + 10, paddingHorizontal: 16, paddingBottom: 12, borderBottomWidth: 1, borderBottomColor: C.line }}>
        <Text style={{ fontSize: 18, fontFamily: 'Inter_900Black', color: C.text.primary, marginBottom: 12 }}>Timesheet</Text>
        {/* Week nav */}
        <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
          <TouchableOpacity onPress={prevWeek} style={{ width: 32, height: 32, borderRadius: 8, backgroundColor: '#F1F5F9', alignItems: 'center', justifyContent: 'center' }}>
            <ChevronLeft size={16} color={C.text.secondary} />
          </TouchableOpacity>
          <Text style={{ fontSize: 13, fontFamily: 'Inter_600SemiBold', color: C.text.primary }}>
            {weekStart.toLocaleDateString('en-CA',{month:'short',day:'numeric'})} — {weekEnd.toLocaleDateString('en-CA',{month:'short',day:'numeric',year:'numeric'})}
          </Text>
          <TouchableOpacity onPress={nextWeek} disabled={isThisWeek} style={{ width: 32, height: 32, borderRadius: 8, backgroundColor: '#F1F5F9', alignItems: 'center', justifyContent: 'center', opacity: isThisWeek ? 0.4 : 1 }}>
            <ChevronRight size={16} color={C.text.secondary} />
          </TouchableOpacity>
        </View>
      </View>

      <ScrollView contentContainerStyle={{ padding: 16, gap: 12, paddingBottom: 100 }}
        refreshControl={<RefreshControl refreshing={refresh} onRefresh={() => { setRefresh(true); load(); }} tintColor={C.sky} />}>

        {/* Clock in/out (only current week) */}
        {isThisWeek && (
          <View style={{ backgroundColor: 'white', borderRadius: 16, padding: 16, borderWidth: 1, borderColor: C.line }}>
            <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 14 }}>
              <View>
                <Text style={{ fontSize: 13, fontFamily: 'Inter_700Bold', color: C.text.primary }}>{new Date().toLocaleDateString('en-CA',{weekday:'long',month:'long',day:'numeric'})}</Text>
                {isClockedIn && <Text style={{ fontSize: 12, color: C.pass, fontFamily: 'Inter_600SemiBold', marginTop: 3 }}>Since {fmtTime(today?.clock_in)}</Text>}
              </View>
              <View style={{ alignItems: 'center' }}>
                <View style={{ width: 8, height: 8, borderRadius: 4, backgroundColor: isClockedIn ? C.pass : '#CBD5E1' }} />
                <Text style={{ fontSize: 10, color: isClockedIn ? C.pass : C.text.muted, marginTop: 3 }}>{isClockedIn ? 'Active' : 'Off'}</Text>
              </View>
            </View>
            <TouchableOpacity onPress={handleClock} disabled={clocking}
              style={{ height: 44, borderRadius: 12, backgroundColor: isClockedIn ? C.fail : C.pass, alignItems: 'center', justifyContent: 'center', flexDirection: 'row', gap: 8, opacity: clocking ? 0.7 : 1 }}>
              <Clock size={16} color="white" />
              <Text style={{ color: 'white', fontFamily: 'Inter_700Bold', fontSize: 14 }}>{clocking ? '…' : isClockedIn ? 'Clock Out' : 'Clock In'}</Text>
            </TouchableOpacity>
          </View>
        )}

        {/* Summary */}
        <View style={{ backgroundColor: C.navy, borderRadius: 16, padding: 16, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-around' }}>
          <View style={{ alignItems: 'center' }}>
            <Text style={{ color: 'white', fontSize: 26, fontFamily: 'Inter_900Black' }}>{fmtHrs(totalMins)}</Text>
            <Text style={{ color: 'rgba(255,255,255,0.5)', fontSize: 11 }}>Total Hours</Text>
          </View>
          <View style={{ width: 1, height: 40, backgroundColor: 'rgba(255,255,255,0.15)' }} />
          <View style={{ alignItems: 'center' }}>
            <Text style={{ color: 'white', fontSize: 26, fontFamily: 'Inter_900Black' }}>{entries.filter(e => e.clock_in && e.clock_out).length}</Text>
            <Text style={{ color: 'rgba(255,255,255,0.5)', fontSize: 11 }}>Days Worked</Text>
          </View>
        </View>

        {/* Daily entries */}
        {loading ? [1,2,3].map(i => <Skeleton key={i} style={{ height: 56, borderRadius: 14 }} />) :
          days.map(day => {
            const key  = day.toISOString().split('T')[0];
            const ent  = entries.find(e => e.date === key);
            const mins = minutesBetween(ent?.clock_in, ent?.clock_out);
            const isToday = key === new Date().toISOString().split('T')[0];
            const isExp = expanded === key;
            return (
              <TouchableOpacity key={key} onPress={() => ent && setExpanded(isExp ? null : key)}
                style={{ backgroundColor: 'white', borderRadius: 14, borderWidth: 1, borderColor: isToday ? C.sky + '50' : C.line, overflow: 'hidden' }}>
                <View style={{ flexDirection: 'row', alignItems: 'center', padding: 14, gap: 12 }}>
                  <View style={{ width: 40, height: 40, borderRadius: 10, backgroundColor: ent ? '#F0FDF4' : '#F8FAFC', alignItems: 'center', justifyContent: 'center' }}>
                    <Text style={{ fontSize: 15, fontFamily: 'Inter_700Bold', color: ent ? C.pass : C.text.muted }}>{day.getDate()}</Text>
                  </View>
                  <View style={{ flex: 1 }}>
                    <Text style={{ fontSize: 13, fontFamily: 'Inter_600SemiBold', color: C.text.primary }}>
                      {day.toLocaleDateString('en-CA',{weekday:'long'})}
                      {isToday && <Text style={{ color: C.sky }}> (Today)</Text>}
                    </Text>
                    <Text style={{ fontSize: 11, color: C.text.muted, fontFamily: 'Inter_400Regular', marginTop: 2 }}>
                      {ent ? `${fmtTime(ent.clock_in)} — ${fmtTime(ent.clock_out)}` : 'No record'}
                    </Text>
                  </View>
                  <Text style={{ fontSize: 14, fontFamily: 'Inter_700Bold', color: ent ? C.text.primary : C.text.muted }}>{ent ? fmtHrs(mins) : '—'}</Text>
                  {ent && <ChevronDown size={14} color={C.text.muted} style={{ transform: [{ rotate: isExp ? '180deg' : '0deg' }] }} />}
                </View>
                {isExp && ent && (
                  <View style={{ borderTopWidth: 1, borderTopColor: C.line, paddingHorizontal: 14, paddingVertical: 10 }}>
                    <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
                      <View style={{ alignItems: 'center', flex: 1 }}>
                        <Text style={{ fontSize: 10, color: C.text.muted, textTransform: 'uppercase', letterSpacing: 0.5 }}>Clock In</Text>
                        <Text style={{ fontSize: 16, fontFamily: 'Inter_700Bold', color: C.pass, marginTop: 3 }}>{fmtTime(ent.clock_in)}</Text>
                      </View>
                      <View style={{ width: 1, backgroundColor: C.line }} />
                      <View style={{ alignItems: 'center', flex: 1 }}>
                        <Text style={{ fontSize: 10, color: C.text.muted, textTransform: 'uppercase', letterSpacing: 0.5 }}>Clock Out</Text>
                        <Text style={{ fontSize: 16, fontFamily: 'Inter_700Bold', color: ent.clock_out ? C.fail : C.text.muted, marginTop: 3 }}>{fmtTime(ent.clock_out)}</Text>
                      </View>
                      <View style={{ width: 1, backgroundColor: C.line }} />
                      <View style={{ alignItems: 'center', flex: 1 }}>
                        <Text style={{ fontSize: 10, color: C.text.muted, textTransform: 'uppercase', letterSpacing: 0.5 }}>Hours</Text>
                        <Text style={{ fontSize: 16, fontFamily: 'Inter_700Bold', color: C.navy, marginTop: 3 }}>{fmtHrs(mins)}</Text>
                      </View>
                    </View>
                  </View>
                )}
              </TouchableOpacity>
            );
          })
        }
      </ScrollView>
    </View>
  );
}
