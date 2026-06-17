import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import * as Location from 'expo-location';
import { useCallback, useEffect, useState } from 'react';
import {
  ActivityIndicator,
  SafeAreaView,
  ScrollView,
  StatusBar,
  StyleSheet,
  Text,
  View,
} from 'react-native';

// ---------------------------------------------------------------------------
// Color palette (React Native Activity Specifications)
// ---------------------------------------------------------------------------
const COLORS = {
  deepCrimson: '#4A0E17',
  darkBurgundy: '#2A080C',
  metallicGold: '#D4AF37',
  pureWhite: '#FFFFFF',
  mediumGray: '#A3A3A3',
  translucentWhite: 'rgba(255,255,255,0.07)',
  softWhiteBorder: 'rgba(255,255,255,0.12)',
  translucentBlack: 'rgba(0,0,0,0.2)',
};

const WEEKDAYS = [
  'Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday',
];
const MONTHS = [
  'January', 'February', 'March', 'April', 'May', 'June',
  'July', 'August', 'September', 'October', 'November', 'December',
];

function formatTime(date: Date) {
  let hours = date.getHours();
  const minutes = date.getMinutes();
  const seconds = date.getSeconds();
  const period = hours >= 12 ? 'PM' : 'AM';
  hours = hours % 12;
  if (hours === 0) hours = 12;
  const pad = (n: number) => n.toString().padStart(2, '0');
  return `${hours}:${pad(minutes)}:${pad(seconds)} ${period}`;
}

function formatDate(date: Date) {
  const weekday = WEEKDAYS[date.getDay()];
  const month = MONTHS[date.getMonth()];
  return `${weekday}, ${month} ${date.getDate()}, ${date.getFullYear()}`;
}

function describeWeatherCode(code: number): string {
  if (code === 0) return 'Clear Sky';
  if (code === 1) return 'Mainly Clear';
  if (code === 2) return 'Partly Cloudy';
  if (code === 3) return 'Overcast';
  if (code === 45 || code === 48) return 'Foggy';
  if (code >= 51 && code <= 57) return 'Drizzle';
  if (code >= 61 && code <= 67) return 'Rainy';
  if (code >= 71 && code <= 77) return 'Snowy';
  if (code >= 80 && code <= 82) return 'Rain Showers';
  if (code >= 85 && code <= 86) return 'Snow Showers';
  if (code >= 95) return 'Thunderstorm';
  return 'Unknown';
}

interface WeatherData {
  temperature: number;
  condition: string;
  humidity: number;
  windSpeed: number;
}

export default function HomeScreen() {
  const [now, setNow] = useState(new Date());
  const [locationLabel, setLocationLabel] = useState<string | null>(null);
  const [weather, setWeather] = useState<WeatherData | null>(null);
  const [loading, setLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  useEffect(() => {
    const interval = setInterval(() => setNow(new Date()), 1000);
    return () => clearInterval(interval);
  }, []);

  const loadLocationAndWeather = useCallback(async () => {
    try {
      setErrorMsg(null);

      const { status } = await Location.requestForegroundPermissionsAsync();
      if (status !== 'granted') {
        setErrorMsg('Location permission denied');
        setLoading(false);
        return;
      }

      const position = await Location.getCurrentPositionAsync({});
      const { latitude, longitude } = position.coords;

      const [place] = await Location.reverseGeocodeAsync({ latitude, longitude });
      const city = place?.city || place?.district || place?.name || '';
      const province = place?.subregion || place?.region || '';
      const countryCode = place?.isoCountryCode || place?.country || '';
      const label = [city, province].filter(Boolean).join(' ').trim();
      setLocationLabel(
        [label, countryCode].filter(Boolean).join(', ').toUpperCase() || 'UNKNOWN LOCATION'
      );

      const url =
        `https://api.open-meteo.com/v1/forecast?latitude=${latitude}&longitude=${longitude}` +
        `&current=temperature_2m,relative_humidity_2m,wind_speed_10m,weather_code`;

      const response = await fetch(url);
      const data = await response.json();
      const current = data.current;

      setWeather({
        temperature: Math.round(current.temperature_2m),
        condition: describeWeatherCode(current.weather_code),
        humidity: Math.round(current.relative_humidity_2m),
        windSpeed: Math.round(current.wind_speed_10m),
      });
    } catch (err) {
      console.error(err);
      setErrorMsg('Unable to load weather data');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadLocationAndWeather();
    const refresh = setInterval(loadLocationAndWeather, 1 * 60 * 1000);
    return () => clearInterval(refresh);
  }, [loadLocationAndWeather]);

  return (
    <LinearGradient
      colors={[COLORS.deepCrimson, COLORS.darkBurgundy]}
      style={styles.gradient}>
      <StatusBar barStyle="light-content" />
      <SafeAreaView style={styles.safeArea}>
        <ScrollView
          style={styles.scrollView}
          contentContainerStyle={styles.scrollContent}
          showsVerticalScrollIndicator={false}>
          {/* Location pill */}
          <View style={styles.locationPill}>
            <Ionicons name="location-sharp" size={16} color={COLORS.metallicGold} />
            <Text style={styles.locationText}>
              {locationLabel ?? (loading ? 'LOCATING...' : 'LOCATION UNAVAILABLE')}
            </Text>
          </View>

          {/* Current time card */}
          <View style={styles.card}>
            <View style={styles.cardHeader}>
              <Ionicons name="time-outline" size={18} color={COLORS.metallicGold} />
              <Text style={styles.cardLabel}>CURRENT TIME</Text>
            </View>
            <Text style={styles.timeText}>{formatTime(now)}</Text>
            <View style={styles.dateRow}>
              <Ionicons name="calendar-outline" size={14} color={COLORS.mediumGray} />
              <Text style={styles.dateText}>{formatDate(now)}</Text>
            </View>
          </View>

          {/* Weather card */}
          <View style={styles.card}>
            <View style={styles.cardHeader}>
              <Ionicons name="help-circle-outline" size={18} color={COLORS.metallicGold} />
              <Text style={styles.cardLabel}>WEATHER UPDATES</Text>
            </View>

            {loading ? (
              <ActivityIndicator
                color={COLORS.metallicGold}
                style={styles.loadingIndicator}
              />
            ) : errorMsg ? (
              <Text style={styles.errorText}>{errorMsg}</Text>
            ) : (
              <>
                <Text style={styles.tempText}>{weather?.temperature}°C</Text>
                <Text style={styles.conditionText}>{weather?.condition}</Text>

                <View style={styles.statsRow}>
                  <View style={styles.statBox}>
                    <Text style={styles.statLabel}>HUMIDITY</Text>
                    <Text style={styles.statValue}>{weather?.humidity}%</Text>
                  </View>
                  <View style={styles.statDivider} />
                  <View style={styles.statBox}>
                    <Text style={styles.statLabel}>WIND</Text>
                    <Text style={styles.statValue}>{weather?.windSpeed} km/h</Text>
                  </View>
                </View>
              </>
            )}
          </View>

          {/* React Native card */}
          <View style={styles.card}>
            <View style={styles.cardHeader}>
              <Ionicons name="logo-react" size={18} color={COLORS.metallicGold} />
              <Text style={styles.cardLabel}>REACT NATIVE</Text>
            </View>
            <Text style={styles.signatureText}>SIR MAGS</Text>
          </View>
        </ScrollView>

        {/* Footer — pinned to the bottom of the screen, outside the scroll area */}
        <View style={styles.footerContainer}>
          <View style={styles.footerRow}>
            <Ionicons name="logo-react" size={12} color={COLORS.metallicGold} />
            <Text style={styles.footerText}>REACT NATIVE · LIVE MONITORS</Text>
          </View>
        </View>
      </SafeAreaView>
    </LinearGradient>
  );
}

const styles = StyleSheet.create({
  gradient: {
    flex: 1,
  },
  safeArea: {
    flex: 1,
  },
  scrollView: {
    flex: 1,
  },
  scrollContent: {
    paddingHorizontal: 20,
    paddingTop: 20,
    paddingBottom: 20,
    alignItems: 'center',
  },
  locationPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: COLORS.translucentBlack,
    borderWidth: 1,
    borderColor: COLORS.softWhiteBorder,
    paddingHorizontal: 20,
    paddingVertical: 12,
    borderRadius: 30,
    marginBottom: 28,
  },
  locationText: {
    color: COLORS.pureWhite,
    fontSize: 13,
    fontWeight: '700',
    letterSpacing: 0.5,
  },
  card: {
    width: '100%',
    backgroundColor: COLORS.translucentWhite,
    borderWidth: 1,
    borderColor: COLORS.softWhiteBorder,
    borderRadius: 20,
    padding: 22,
    marginBottom: 20,
  },
  cardHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginBottom: 16,
  },
  cardLabel: {
    color: COLORS.metallicGold,
    fontSize: 12,
    fontWeight: '700',
    letterSpacing: 1,
  },
  timeText: {
    color: COLORS.pureWhite,
    fontSize: 38,
    fontWeight: '800',
    marginBottom: 10,
  },
  dateRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  dateText: {
    color: COLORS.mediumGray,
    fontSize: 14,
  },
  loadingIndicator: {
    marginVertical: 20,
  },
  errorText: {
    color: COLORS.mediumGray,
    fontSize: 14,
    marginVertical: 10,
  },
  tempText: {
    color: COLORS.pureWhite,
    fontSize: 44,
    fontWeight: '800',
    marginBottom: 6,
  },
  conditionText: {
    color: COLORS.pureWhite,
    fontSize: 16,
    fontWeight: '500',
    marginBottom: 18,
  },
  statsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: COLORS.translucentBlack,
    borderRadius: 14,
    paddingVertical: 14,
  },
  statBox: {
    flex: 1,
    alignItems: 'center',
  },
  statDivider: {
    width: 1,
    height: 30,
    backgroundColor: COLORS.softWhiteBorder,
  },
  statLabel: {
    color: COLORS.mediumGray,
    fontSize: 11,
    letterSpacing: 0.5,
    marginBottom: 6,
  },
  statValue: {
    color: COLORS.pureWhite,
    fontSize: 16,
    fontWeight: '700',
  },
  signatureText: {
    color: COLORS.pureWhite,
    fontSize: 30,
    fontWeight: '800',
    textAlign: 'center',
  },
  footerContainer: {
    alignItems: 'center',
    paddingVertical: 16,
    paddingHorizontal: 20,
  },
  footerDivider: {
    width: 60,
    height: 1,
    backgroundColor: COLORS.metallicGold,
    opacity: 0.5,
    marginBottom: 14,
  },
  footerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  footerText: {
    color: COLORS.mediumGray,
    fontSize: 11,
    letterSpacing: 0.5,
  },
});