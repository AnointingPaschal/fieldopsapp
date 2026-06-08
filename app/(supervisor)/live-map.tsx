import { useEffect, useState, useCallback } from 'react';
import { View, Text, ScrollView, TouchableOpacity, RefreshControl } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import MapView, { Marker, Polyline, PROVIDER_GOOGLE } from 'react-native-maps';
import { Navigation, Users, Zap, Wifi, WifiOff, Clock, ChevronDown, ChevronUp } from 'lucide-react-native';
import { fetchWorkersWithLocations, fetchWorkerRoute, fetchCurrentUser } from '@/lib/api';
import { supabase } from '@/lib/supabase';
import { Skeleton } from '@/components/ui/Skeleton';
import { C } from '@/constants/colours';

function timeAgo(iso: string | null) {
  if (!iso) return 'No location yet';
  const s = Math.floor((Date.now() - new Date(iso).getTime()) / 1000);
  if (s < 60) return `${s}s ago`;
  if (s < 3600) return `${Math.floor(s/60)}m ago`;
  return `${Math.floor(s/3600)}h ago`;
}

export default function LiveMapScreen() {
  const insets = useSafeAreaInsets();
  const [workers,  setWorkers]  = useState<any[]>([]);
  const [routes,   setRoutes]   = useState<Record<string, any[]>>({});
  const [user,     setUser]     = useState<any>(null);
  const [loading,  setLoading]  = useState(true);
  const [refresh,  setRefresh]  = useState(false);
  const [live,     setLive]     = useState(false);
  const [expanded, setExpanded] = useState<string | null>(null);

  const load = useCallback(async () => {
    const [ws, u] = await Promise.all([fetchWorkersWithLocations(), fetchCurrentUser()]);
    setWorkers(ws); setUser(u);
    const today = new Date(); today.setHours(0,0,0,0);
    const pairs = await Promise.all(ws.map(w => fetchWorkerRoute(w.id, today.toISOString()).then(pts => [w.id, pts] as const)));
    const map: Record<string, any[]> = {};
    pairs.forEach(([id, pts]) => { if (pts.length) map[id] = pts; });
    setRoutes(map); setLoading(false); setRefresh(false);
  }, []);

  useEffect(() => { load(); }, []);

  useEffect(() => {
    const ch = supabase.channel(`live-map-mobile-${Date.now()}`)
      .on('postgres_changes', { event:'UPDATE', schema:'public', table:'profiles' }, p => {
        const w = p.new as any;
        if (!w.lat || !w.lng) return;
        setWorkers(prev => prev.map(x => x.id === w.id ? { ...x, ...w } : x));
        setRoutes(prev => ({ ...prev, [w.id]: [...(prev[w.id]||[]), { lat:w.lat, lng:w.lng, recorded_at:w.location_updated_at||new Date().toISOString() }] }));
      })
      .subscribe(s => setLive(s === 'SUBSCRIBED'));
    return () => { supabase.removeChannel(ch); };
  }, []);

  const active = workers.filter(w => w.activeTask).length;
  const avail  = workers.filter(w => w.available && !w.activeTask).length;

  return (
    <View style={{ flex: 1, backgroundColor: C.bg }}>
      <View style={{ backgroundColor: 'white', paddingTop: insets.top + 10, paddingHorizontal: 16, paddingBottom: 12, borderBottomWidth: 1, borderBottomColor: C.line }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
          <View>
            <Text style={{ fontSize: 18, fontFamily: 'Inter_900Black', color: C.text.primary }}>Live Map</Text>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4, marginTop: 2 }}>
              {live ? <Wifi size={11} color={C.pass} /> : <WifiOff size={11} color={C.text.muted} />}
              <Text style={{ fontSize: 10, color: live ? C.pass : C.text.muted, fontFamily: 'Inter_700Bold' }}>{live ? 'Live' : 'Connecting…'}</Text>
            </View>
          </View>
          <View style={{ flexDirection: 'row', gap: 10 }}>
            {[{l:'On Map',v:workers.length,c:C.sky},{l:'On Task',v:active,c:C.warn},{l:'Available',v:avail,c:C.pass}].map(({l,v,c}) => (
              <View key={l} style={{ alignItems: 'center' }}>
                <Text style={{ fontSize: 18, fontFamily: 'Inter_900Black', color: c }}>{loading?'—':v}</Text>
                <Text style={{ fontSize: 9, color: C.text.muted, fontFamily: 'Inter_400Regular' }}>{l}</Text>
              </View>
            ))}
          </View>
        </View>
      </View>

      <ScrollView contentContainerStyle={{ padding: 16, gap: 12, paddingBottom: 100 }}
        refreshControl={<RefreshControl refreshing={refresh} onRefresh={() => { setRefresh(true); load(); }} tintColor={C.sky} />}>
        {loading ? [1,2,3].map(i => <Skeleton key={i} style={{ height: 80, borderRadius: 16 }} />) :
          workers.map(w => {
            const isExp = expanded === w.id;
            const routePts = routes[w.id] || [];
            return (
              <View key={w.id} style={{ backgroundColor: 'white', borderRadius: 16, borderWidth: 1, borderColor: isExp ? C.sky + '50' : C.line, overflow: 'hidden' }}>
                <TouchableOpacity onPress={() => setExpanded(isExp ? null : w.id)}
                  style={{ flexDirection: 'row', alignItems: 'center', padding: 14, gap: 12 }}>
                  <View style={{ width: 44, height: 44, borderRadius: 22, backgroundColor: C.navy, alignItems: 'center', justifyContent: 'center', position: 'relative' }}>
                    <Text style={{ color: 'white', fontFamily: 'Inter_700Bold', fontSize: 13 }}>{w.name.split(' ').map((n: string) => n[0]).join('').slice(0,2)}</Text>
                    {w.activeTask
                      ? <View style={{ position:'absolute', bottom:0, right:0, width:12, height:12, borderRadius:6, backgroundColor:C.warn, borderWidth:2, borderColor:'white' }} />
                      : w.available
                        ? <View style={{ position:'absolute', bottom:0, right:0, width:12, height:12, borderRadius:6, backgroundColor:C.pass, borderWidth:2, borderColor:'white' }} />
                        : null}
                  </View>
                  <View style={{ flex: 1 }}>
                    <Text style={{ fontSize: 14, fontFamily: 'Inter_700Bold', color: C.text.primary }}>{w.name}</Text>
                    <Text style={{ fontSize: 11, color: C.text.muted, fontFamily: 'Inter_400Regular' }}>{w.job_title}</Text>
                    {w.activeTask && <Text style={{ fontSize: 11, color: C.warn, fontFamily: 'Inter_600SemiBold', marginTop: 2 }}>On Task: {w.activeTask.type}</Text>}
                  </View>
                  <View style={{ alignItems: 'flex-end', gap: 4 }}>
                    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 3 }}>
                      <Clock size={10} color={C.text.muted} />
                      <Text style={{ fontSize: 10, color: C.text.muted }}>{timeAgo(w.location_updated_at)}</Text>
                    </View>
                    {isExp ? <ChevronUp size={16} color={C.sky} /> : <ChevronDown size={16} color={C.text.muted} />}
                  </View>
                </TouchableOpacity>

                {isExp && (
                  <View style={{ borderTopWidth: 1, borderTopColor: C.line }}>
                    {w.lat && w.lng ? (
                      <>
                        <MapView
                          provider={PROVIDER_GOOGLE}
                          style={{ height: 240, width: '100%' }}
                          initialRegion={{ latitude: w.lat, longitude: w.lng, latitudeDelta: 0.01, longitudeDelta: 0.01 }}>
                          <Marker coordinate={{ latitude: w.lat, longitude: w.lng }} title={w.name} pinColor={w.activeTask ? C.warn : C.pass} />
                          {routePts.length > 1 && (
                            <Polyline coordinates={routePts.map(p => ({ latitude: p.lat, longitude: p.lng }))} strokeColor={C.sky} strokeWidth={3} />
                          )}
                        </MapView>
                        <View style={{ flexDirection: 'row', justifyContent: 'space-between', padding: 12 }}>
                          <Text style={{ fontSize: 11, color: C.text.muted, fontFamily: 'Inter_400Regular' }}>{w.lat.toFixed(5)}, {w.lng.toFixed(5)}</Text>
                          <Text style={{ fontSize: 11, color: C.text.muted }}>{routePts.length} GPS points today</Text>
                        </View>
                      </>
                    ) : (
                      <View style={{ padding: 32, alignItems: 'center' }}>
                        <Navigation size={28} color={C.text.muted} />
                        <Text style={{ color: C.text.muted, fontSize: 13, fontFamily: 'Inter_600SemiBold', marginTop: 10 }}>No GPS location yet</Text>
                      </View>
                    )}
                  </View>
                )}
              </View>
            );
          })
        }
      </ScrollView>
    </View>
  );
}
