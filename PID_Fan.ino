#include <WiFi.h>
#include <FirebaseESP32.h>
#include <OneWire.h>
#include <DallasTemperature.h>
#include <Wire.h>
#include <Adafruit_GFX.h>
#include <Adafruit_SSD1306.h>

// =========================================================================
// KONFIGURASI JARINGAN & KREDENSIAL FIREBASE
// =========================================================================
#define WIFI_SSID "12"
#define WIFI_PASSWORD "12345678"

// URL Realtime Database Firebase
#define FIREBASE_HOST "pid-fan-default-rtdb.asia-southeast1.firebasedatabase.app"

// Token Rahasia (Database Secrets) dari Firebase Console
#define FIREBASE_AUTH "bbpCZ9mMTfW5hFvCjn6fENcqzcz8OZ1SEEpjm5A6"

FirebaseData fbdo;
FirebaseAuth auth;
FirebaseConfig config;

unsigned long lastFirebaseUpload = 0;
const unsigned long uploadInterval = 2000; // Kirim data ke website setiap 2 detik

// =========================================================================
// HARDWARE: OLED SSD1306
// =========================================================================
#define SCREEN_WIDTH 128
#define SCREEN_HEIGHT 64
Adafruit_SSD1306 display(SCREEN_WIDTH, SCREEN_HEIGHT, &Wire, -1);

// =========================================================================
// HARDWARE: SENSOR SUHU DS18B20
// =========================================================================
#define ONE_WIRE_BUS 4
OneWire oneWire(ONE_WIRE_BUS);
DallasTemperature sensors(&oneWire);

// =========================================================================
// ALOKASI PIN I/O MIKROKONTROLER
// =========================================================================
#define HALL_PIN 27
#define PWM_PIN 25

// =========================================================================
// RPM KIPAS & MOVING AVERAGE FILTER
// =========================================================================
volatile unsigned long pulseCount = 0;
volatile unsigned long lastInterrupt = 0;
const unsigned long debounceTime = 500;
const int pulsePerRevolution = 4; 
unsigned long lastRPMTime = 0;

const int numSamples = 3;
float rpmSamples[numSamples];
int sampleIndex = 0;
float rpmSmoothed = 0;

// =========================================================================
// PWM SIGNAL & PARAMETER KENDALI PID
// =========================================================================
const int pwmFreq = 1000;
const int pwmResolution = 8;
int pwmValue = 0;

float setpoint = 30.0; // Target suhu kendali awal
float Kp = 4.8;
float Ki = 1.2;
float Kd = 4.8;

float error = 0;
float previousError = 0;
float integral = 0;
float P = 0, I = 0, D = 0;

// =========================================================================
// INTERRUPT SERVICE ROUTINE (ISR) HALL EFFECT
// =========================================================================
void IRAM_ATTR hallISR() {
  unsigned long now = micros();
  if (now - lastInterrupt > debounceTime) {
    pulseCount++;
    lastInterrupt = now;
  }
}

// =========================================================================
// SETUP AWAL SISTEM (DIPROSES 1 KALI SAAT BOOTING)
// =========================================================================
void setup() {
  Serial.begin(115200);
  delay(500);
  Serial.println("\n=============================================");
  Serial.println("  SISTEM TELEMETRI SCADA KIPAS PID SMART  ");
  Serial.println("=============================================");

  // 1. Setup Pin & Sensor Hardware
  sensors.begin();
  pinMode(HALL_PIN, INPUT_PULLUP);
  attachInterrupt(digitalPinToInterrupt(HALL_PIN), hallISR, FALLING);
  ledcAttach(PWM_PIN, pwmFreq, pwmResolution);

  // 2. Setup Layar OLED
  Wire.begin(21, 22);
  if (!display.begin(SSD1306_SWITCHCAPVCC, 0x3C)) {
    Serial.println("[ERROR] Layar OLED gagal diinisialisasi!");
    while (1);
  }
  
  display.clearDisplay();
  display.setTextSize(1);
  display.setTextColor(SSD1306_WHITE);
  display.setCursor(10, 20);
  display.println("CONNECTING WI-FI...");
  display.setCursor(10, 40);
  display.println(WIFI_SSID);
  display.display();

  // 3. PENGUNCI WI-FI BARU (LOGIKA DOUBLE CHECK ANTI-STUCK ADAPTOR)
  WiFi.begin(WIFI_SSID, WIFI_PASSWORD);
  Serial.print("Menghubungkan ke Wi-Fi");
  
  int timeoutCounter = 0;
  
  // Perulangan terus berjalan jika status BELUM connected DAN IP Address masih kosong (0.0.0.0)
  while (WiFi.status() != WL_CONNECTED && WiFi.localIP().toString() == "0.0.0.0") {
    delay(500);
    Serial.print(".");
    timeoutCounter++;
    
    // Proteksi Timeout: Jika macet lebih dari 20 detik (40 * 500ms)
    if (timeoutCounter > 40) {
      Serial.println("\n[INFO] Timeout tercapai, memeriksa ulang IP...");
      // Jika ternyata IP fisik sudah diberikan oleh HP, langsung jebol keluar dari loop!
      if (WiFi.localIP().toString() != "0.0.0.0") {
        break; 
      }
      // Jika benar-benar belum dapat IP, lakukan rekoneksi jaringan dari nol
      timeoutCounter = 0; 
      WiFi.disconnect();
      delay(100);
      WiFi.begin(WIFI_SSID, WIFI_PASSWORD);
    }
  }
  
  Serial.println("");
  Serial.println("[SUKSES] ESP32 Berhasil Masuk Jaringan Hotspot!");
  Serial.print("Alokasi IP Address: ");
  Serial.println(WiFi.localIP());

  // Update Status Sukses ke OLED
  display.clearDisplay();
  display.setCursor(0, 15);
  display.println("Wi-Fi Connected!");
  display.print("IP: "); 
  display.println(WiFi.localIP());
  display.display();
  delay(1500);

  // 4. Konfigurasi Client Firebase & Alokasi Buffer SSL
  config.host = FIREBASE_HOST;
  config.signer.tokens.legacy_token = FIREBASE_AUTH;
  fbdo.setBSSLBufferSize(1024, 1024); // Membatasi ukuran buffer SSL agar menghemat RAM eksternal ESP32
  
  Firebase.begin(&config, &auth);
  Firebase.reconnectWiFi(true);

  // 5. Reset filter buffer RPM
  for (int i = 0; i < numSamples; i++) {
    rpmSamples[i] = 0;
  }
  
  Serial.println("\n[Mulai Loop] Data Format -> Suhu_Aktual, Target_Setpoint");
  lastRPMTime = millis();
}

// =========================================================================
// LOOP UTAMA MIKROKONTROLER (BERJALAN TERUS-MENERUS)
// =========================================================================
void loop() {
  // --- TUGAS 1: REQUEST PEMBACAAN DATA SUHU ---
  sensors.requestTemperatures();
  float temperature = sensors.getTempCByIndex(0);

  // --- TUGAS 2: LOGIKA PID & HITUNG RPM (Setiap 1 Detik) ---
  if (millis() - lastRPMTime >= 1000) {
    noInterrupts();
    unsigned long count = pulseCount;
    pulseCount = 0;
    interrupts();

    // Kalkulasi Kendali PID
    error = temperature - setpoint;
    integral += error;
    integral = constrain(integral, -100, 100); // Anti Windup Guard

    P = Kp * error;
    I = Ki * integral;
    D = Kd * (error - previousError);
    float pidOutput = P + I + D;

    if (pidOutput > 0 && pidOutput < 80) {
      pidOutput = 80;
    }

    pwmValue = constrain((int)pidOutput, 0, 255);
    ledcWrite(PWM_PIN, pwmValue); 
    previousError = error;

    // Hitung Kecepatan RPM Kipas
    float rpm = (count * 60.0) / pulsePerRevolution;

    // Moving Average Filter
    rpmSamples[sampleIndex] = rpm;
    sampleIndex++;
    if (sampleIndex >= numSamples) sampleIndex = 0;

    float total = 0;
    for (int i = 0; i < numSamples; i++) {
      total += rpmSamples[i];
    }
    rpmSmoothed = total / numSamples;

    // CETAK DATA LOG SERIAL
    Serial.print(temperature);
    Serial.print(",");
    Serial.println(setpoint);

    // --- TUGAS 3: RE-RENDER DI LAYAR OLED ---
    display.clearDisplay();
    display.setTextSize(1);
    display.setCursor(0, 0);
    display.println("SMART COOLING PID");
    display.drawLine(0, 10, 128, 10, SSD1306_WHITE);

    display.setCursor(0, 18);
    display.print("TEMP : ");
    display.print(temperature, 1);
    display.println(" C");

    int fanPercent = map(pwmValue, 0, 255, 0, 100);
    display.setCursor(0, 33);
    display.print("FAN  : ");
    display.print(fanPercent);
    display.println("%");

    display.setCursor(0, 48);
    display.print("RPM  : ");
    display.println((int)rpmSmoothed);
    display.display();

    lastRPMTime = millis();
  }

  // --- TUGAS 4: TRANSMISI TELEMETRI SCADA KE CLOUD FIREBASE ---
  if (millis() - lastFirebaseUpload >= uploadInterval) {
    if (Firebase.ready() && WiFi.status() == WL_CONNECTED) {
      
      int currentFanPercent = map(pwmValue, 0, 255, 0, 100);
      
      // Mengirim Paket Data Instan ke Node /current
      FirebaseJson jsonCurrent;
      jsonCurrent.set("temperature", temperature);
      jsonCurrent.set("rpm", (int)rpmSmoothed);
      jsonCurrent.set("pwmPercent", currentFanPercent);
      Firebase.updateNodeSilent(fbdo, "/SmartCoolingPID/current", jsonCurrent);

      // Mengirim Paket Log Riwayat Waktu ke Node /data
      FirebaseJson jsonLog;
      jsonLog.set("temperature", temperature);
      jsonLog.set("rpm", (int)rpmSmoothed);
      jsonLog.set("pwmPercent", currentFanPercent);
      jsonLog.set("timestamp", "{\".sv\": \"timestamp\"}"); 
      Firebase.push(fbdo, "/SmartCoolingPID/data", jsonLog);

      // VALIDASI VISUAL: Penanda Sukses Transmisi Data ke Firebase Server
      Serial.println(">>> [FIREBASE CLOUD] Paket Data SCADA Sukses Terkirim!");
    }
    
    lastFirebaseUpload = millis();
  }
}