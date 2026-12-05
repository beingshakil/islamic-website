"use client";
import { useState, useEffect } from 'react';
import SettingsModal from '@/components/SettingsModal';
import PrayerHero from '@/components/home/PrayerHero';
import ResourceGrid from '@/components/home/ResourceGrid';
import RamadanStrip from '@/components/home/RamadanStrip';
import DailyInspiration from '@/components/home/DailyInspiration';
import { formatTime } from '@/utils/time';
import { fetchPrayerTimes, primePrayerCache, RateLimitError, usePrayerTimes, type PrayerQuery } from '@/utils/prayerApi';
import { apiDate } from '@/utils/dates';
import { CALCULATION_METHODS, getTimePartsInZone } from '@/utils/prayerMethods';

interface HomeClientProps {
  initialHadith: any;
  initialDua: any;
  initialPrayerData: any;
  initialSettings: any;
  hasGeoHeader?: boolean;
}

export default function HomeClient({ initialHadith, initialDua, initialPrayerData, initialSettings, hasGeoHeader = false }: HomeClientProps) {
  const [isSettingsOpen, setIsSettingsOpen] = useState(false);
  const [prayerData, setPrayerData] = useState<any>(initialPrayerData);
  const [hadithData, setHadithData] = useState<any>(initialHadith);
  const [duaData, setDuaData] = useState<any>(initialDua);
  const [loadingPrayer, setLoadingPrayer] = useState(!initialPrayerData);
  const [loadingDaily, setLoadingDaily] = useState(!initialHadith || !initialDua);
  const [currentDate, setCurrentDate] = useState({ gregorian: '', hijri: '' });
  const [timer, setTimer] = useState({ current: '', next: '', remaining: '', nextTime: '', endTime: '', isGap: false });
  const [gpsLocation, setGpsLocation] = useState<string | null>(null);
  const [userSettings, setUserSettings] = useState<any>(initialSettings || {
    locationType: 'auto',
    country: 'Bangladesh',
    city: 'Dhaka',
    timeFormat: '12',
    juristicMethod: '',
    calculationMethod: '',
    tune: ''
  });
  const [settingsLoaded, setSettingsLoaded] = useState(false);
  // Day picked in the hero's date control (null = today) and the place query in use.
  const [selectedIso, setSelectedIso] = useState<string | null>(null);
  const [activeQuery, setActiveQuery] = useState<PrayerQuery | null>(null);

  // The server already fetched prayer times for the saved city; reuse them instead of re-fetching.
  useState(() => {
    if (typeof window !== 'undefined' && initialPrayerData && initialSettings) {
      primePrayerCache({
        ...(initialSettings.latitude != null && initialSettings.longitude != null
          ? { latitude: initialSettings.latitude, longitude: initialSettings.longitude }
          : { city: initialSettings.city, country: initialSettings.country }),
        school: initialSettings.juristicMethod || undefined,
        method: initialSettings.calculationMethod || undefined,
        tune: initialSettings.tune || undefined,
      }, initialPrayerData);
    }
  });

  const calculationMethods = CALCULATION_METHODS;

  // Load settings from localStorage on mount
  useEffect(() => {
    try {
      const savedSettings = localStorage.getItem('islamic-website-settings');
      if (savedSettings) {
        setUserSettings(JSON.parse(savedSettings));
      }
    } catch (e) {
      console.error('Error parsing saved settings:', e);
    } finally {
      setSettingsLoaded(true);
    }
  }, []);

  const setCookie = (name: string, value: string, days: number) => {
    const expires = new Date();
    expires.setTime(expires.getTime() + (days * 24 * 60 * 60 * 1000));
    document.cookie = `${name}=${value};expires=${expires.toUTCString()};path=/;SameSite=Lax`;
  };

  const handleSettingsSave = (newSettings: any) => {
    setUserSettings(newSettings);
    localStorage.setItem('islamic-website-settings', JSON.stringify(newSettings));
    setCookie('user-settings', JSON.stringify(newSettings), 30);
  };

  // Prayer Logic Calculation
  useEffect(() => {
    if (!prayerData) return;

    const minusOneMinute = (t: string) => {
      const [h, m] = t.split(':').map(Number);
      let total = h * 60 + m - 1;
      if (total < 0) total += 24 * 60;
      return `${String(Math.floor(total / 60)).padStart(2, '0')}:${String(total % 60).padStart(2, '0')}`;
    };

    const updateTimer = () => {
      const { hour: nowH, minute: nowM, second: nowS } = getTimePartsInZone(prayerData.timezone);
      const nowSeconds = nowH * 3600 + nowM * 60 + nowS;
      const timings = prayerData.timings;

      const prayerNames = ['Fajr', 'Sunrise', 'Dhuhr', 'Asr', 'Maghrib', 'Isha'];
      const prayerTimes: { name: string; timeStr: string; seconds: number }[] = [];

      prayerNames.forEach(name => {
        const timeStr = timings[name];
        if (!timeStr) return;

        const [hours, minutes] = timeStr.split(':');
        const seconds = parseInt(hours, 10) * 3600 + parseInt(minutes, 10) * 60;
        prayerTimes.push({ name, timeStr, seconds });
      });

      if (prayerTimes.length === 0) return;

      let currentIdx = -1;
      let nextIdx = 0;

      for (let i = 0; i < prayerTimes.length; i++) {
        if (nowSeconds >= prayerTimes[i].seconds) {
          currentIdx = i;
        } else {
          nextIdx = i;
          break;
        }
      }

      let nextPrayer = prayerTimes[nextIdx];
      let diffSeconds: number;

      if (nowSeconds >= prayerTimes[prayerTimes.length - 1].seconds) {
        currentIdx = prayerTimes.length - 1; // Isha
        nextIdx = 0; // Fajr
        nextPrayer = prayerTimes[0];
        diffSeconds = (24 * 3600 - nowSeconds) + nextPrayer.seconds;
      } else {
        diffSeconds = nextPrayer.seconds - nowSeconds;
      }

      const hours = Math.floor(diffSeconds / 3600);
      const minutes = Math.floor((diffSeconds % 3600) / 60);
      const seconds = diffSeconds % 60;

      const formattedRemaining = `${String(hours).padStart(2, '0')}:${String(minutes).padStart(2, '0')}:${String(seconds).padStart(2, '0')}`;
      const currentName = currentIdx >= 0 ? prayerTimes[currentIdx].name : 'Isha';
      const isNonPrayer = currentName === 'Sunrise';
      const endRaw = currentName === 'Asr' ? (timings.Sunset || nextPrayer.timeStr) : nextPrayer.timeStr;

      setTimer({
        current: currentName,
        next: nextPrayer.name,
        remaining: formattedRemaining,
        nextTime: formatTime(nextPrayer.timeStr, userSettings.timeFormat),
        endTime: isNonPrayer ? '' : formatTime(minusOneMinute(endRaw), userSettings.timeFormat),
        isGap: isNonPrayer
      });
    };

    updateTimer();
    const interval = setInterval(updateTimer, 1000);
    return () => clearInterval(interval);
  }, [prayerData, userSettings.timeFormat]);

  useEffect(() => {
    const today = new Date();
    const gregFormatter = new Intl.DateTimeFormat('en-GB', {
      weekday: 'long',
      day: 'numeric',
      month: 'long',
      year: 'numeric'
    });

    const hijriFormatter = new Intl.DateTimeFormat('en-u-ca-islamic', {
      day: 'numeric',
      month: 'long',
      year: 'numeric'
    });

    setCurrentDate({
      gregorian: gregFormatter.format(today),
      hijri: hijriFormatter.format(today) + ' AH'
    });
  }, []);

  useEffect(() => {
    if (!settingsLoaded) return;

    const loadPrayerTimes = async () => {
      const method = {
        school: userSettings.juristicMethod || undefined,
        method: userSettings.calculationMethod || undefined,
        tune: userSettings.tune || undefined,
      };
      const byCity: PrayerQuery = { city: userSettings.city, country: userSettings.country, ...method };
      let prayerQuery: PrayerQuery = byCity;

      setLoadingPrayer(true);
      try {
        let usedAutoLocation = false;

        if (userSettings.locationType === 'auto') {
          if ("geolocation" in navigator) {
            try {
              const position = await new Promise<GeolocationPosition>((resolve, reject) => {
                navigator.geolocation.getCurrentPosition(resolve, reject, {
                  timeout: 3000,
                  enableHighAccuracy: false
                });
              });
              // Round to ~1 km so small GPS jitter still hits the daily cache.
              prayerQuery = {
                latitude: Math.round(position.coords.latitude * 100) / 100,
                longitude: Math.round(position.coords.longitude * 100) / 100,
                ...method,
              };
              usedAutoLocation = true;
            } catch {
              // GPS denied/unavailable/timed out — fall through to geo headers or IP geolocation.
            }
          }

          if (!usedAutoLocation && hasGeoHeader) {
            prayerQuery = {
              ...(initialSettings?.latitude != null && initialSettings?.longitude != null
                ? { latitude: initialSettings.latitude, longitude: initialSettings.longitude }
                : { city: initialSettings.city, country: initialSettings.country }),
              ...method,
            };
            usedAutoLocation = true;
          }

          if (!usedAutoLocation) {
            try {
              const cachedIp = sessionStorage.getItem('auto-ip-location');
              let ipData = cachedIp ? JSON.parse(cachedIp) : null;
              if (!ipData) {
                const ipRes = await fetch('https://ipwho.is/', { signal: AbortSignal.timeout(3000) });
                if (ipRes.ok) {
                  const raw = await ipRes.json();
                  if (raw?.success && raw.latitude != null && raw.longitude != null) {
                    ipData = {
                      latitude: Math.round(Number(raw.latitude) * 100) / 100,
                      longitude: Math.round(Number(raw.longitude) * 100) / 100,
                      city: raw.city,
                      country: raw.country,
                    };
                    sessionStorage.setItem('auto-ip-location', JSON.stringify(ipData));
                  }
                }
              }
              if (ipData?.latitude != null && ipData?.longitude != null) {
                prayerQuery = { latitude: ipData.latitude, longitude: ipData.longitude, ...method };
                if (ipData.city) setGpsLocation(`${ipData.city}${ipData.country ? `, ${ipData.country}` : ''}`);
                usedAutoLocation = true;
              }
            } catch {
              // IP geolocation unavailable — fall back to default city.
            }
          }

          if (!usedAutoLocation) {
            prayerQuery = byCity;
            setGpsLocation(`Location not detected (using ${userSettings.city})`);
          }
        }

        setActiveQuery(prayerQuery);
        const json = await fetchPrayerTimes(prayerQuery);
        setPrayerData(json);

        if (usedAutoLocation && json?.city) {
          setGpsLocation(`${json.city}${json.country ? `, ${json.country}` : ''}`);
        }
      } catch (error) {
        // Keep showing the server-rendered times if we have them; just log.
        if (error instanceof RateLimitError) console.warn(`Prayer times API rate limited; retry after ${error.retryAfter}s`);
        else console.error('Error fetching prayer times:', error);
      } finally {
        setLoadingPrayer(false);
      }
    };

    loadPrayerTimes();
  }, [userSettings, settingsLoaded]);

  // Fetch daily content if not provided by SSR
  useEffect(() => {
    if (initialHadith && initialDua) return;

    const fetchDailyContent = async () => {
      setLoadingDaily(true);
      try {
        const apiUrl = process.env.NEXT_PUBLIC_API_URL;

        const [hadithRes, duaRes] = await Promise.all([
          fetch(`${apiUrl}/hadith-of-the-day`),
          fetch(`${apiUrl}/dua-of-the-day`)
        ]);
        if (hadithRes.ok) setHadithData(await hadithRes.json());
        if (duaRes.ok) setDuaData(await duaRes.json());
      } catch (error) {
        console.error('Error fetching daily content:', error);
      } finally {
        setLoadingDaily(false);
      }
    };

    fetchDailyContent();
  }, [initialHadith, initialDua]);

  // Times for a picked day; today's data above keeps driving the live countdown.
  const dayQuery: PrayerQuery = activeQuery ?? {
    city: userSettings.city, country: userSettings.country,
    school: userSettings.juristicMethod, method: userSettings.calculationMethod, tune: userSettings.tune || '',
  };
  const day = usePrayerTimes(selectedIso ? { ...dayQuery, date: apiDate(selectedIso) } : null);

  return (
    <>
      <SettingsModal
        isOpen={isSettingsOpen}
        onClose={() => setIsSettingsOpen(false)}
        onSave={handleSettingsSave}
        currentSettings={userSettings}
        detectedLocation={gpsLocation || undefined}
      />

      <PrayerHero
        prayerData={prayerData}
        userSettings={userSettings}
        timer={timer}
        currentDate={currentDate}
        onOpenSettings={() => setIsSettingsOpen(true)}
        calculationMethods={calculationMethods}
        selectedIso={selectedIso}
        onDateChange={setSelectedIso}
        dayData={selectedIso && !day.loading ? day.data : null}
        dayError={selectedIso ? (day.error || (day.retryIn > 0 ? 'The prayer times service is busy. Retrying shortly…' : null)) : null}
      />

      <RamadanStrip
        city={prayerData?.city || userSettings.city || 'Dhaka'}
        country={prayerData?.country || userSettings.country || 'Bangladesh'}
        timings={prayerData?.timings}
        timezone={prayerData?.timezone}
        timeFormat={userSettings.timeFormat}
      />

      <ResourceGrid city={prayerData?.city || userSettings.city || 'Dhaka'} />

      <DailyInspiration
        hadithData={hadithData}
        duaData={duaData}
        loading={loadingDaily}
      />
    </>
  );
}
