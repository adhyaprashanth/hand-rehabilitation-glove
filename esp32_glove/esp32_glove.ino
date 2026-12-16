/*
 * ============================================================================
 * 🧤 Smart Hand Rehabilitation Glove — Auto-Zero Calibrating Firmware
 * 
 * Features:
 *   - AUTO-CALIBRATION ON BOOT: Measures your sensors' exact resting position 
 *     for 2 seconds on startup and sets them ALL to EXACTLY 0% BEND!
 *   - HOME SCREEN: Displayed when hand is resting / open (0% - 15%)
 *   - ACTIVE SCREEN: When a finger bends (> 20%), shows ONLY that finger's name
 *     in large text with its exact bend % and progress bar
 *   - FULL FIST: Detects when all fingers bend together
 * ============================================================================
 */

#include <Wire.h>
#include <Adafruit_GFX.h>
#include <Adafruit_SSD1306.h>

#define SCREEN_WIDTH 128
#define SCREEN_HEIGHT 64
#define OLED_RESET    -1

Adafruit_SSD1306 display(SCREEN_WIDTH, SCREEN_HEIGHT, &Wire, OLED_RESET);
bool oledReady = false;

// I2C Pins on ESP32
#define I2C_SDA  21
#define I2C_SCL  22

// 5 Sensor Pins on ESP32
#define PIN_THUMB   34
#define PIN_INDEX   35
#define PIN_MIDDLE  32
#define PIN_RING    33
#define PIN_LITTLE  36

#define NUM_FINGERS 5
const int NUM_SAMPLES = 30;
const float EMA_ALPHA = 0.25;

// Minimum bend % to trigger active finger display
const int BEND_THRESHOLD = 20;

struct FingerSensor {
  const char* name;
  int pin;
  int rawFlat;         // Automatically captured at startup as 0%
  int rawBent;         // Calculated bent limit
  float filteredRaw;
  int currentRaw;
  int bendPercent;
};

FingerSensor fingers[NUM_FINGERS] = {
  { "THUMB",  PIN_THUMB,  1000, 500, 1000.0, 1000, 0 },
  { "INDEX",  PIN_INDEX,  1000, 500, 1000.0, 1000, 0 },
  { "MIDDLE", PIN_MIDDLE, 1000, 500, 1000.0, 1000, 0 },
  { "RING",   PIN_RING,   1000, 500, 1000.0, 1000, 0 },
  { "LITTLE", PIN_LITTLE, 1000, 500, 1000.0, 1000, 0 }
};

int readAveragedADC(int pin) {
  analogRead(pin);
  delayMicroseconds(40);

  long sum = 0;
  for (int i = 0; i < NUM_SAMPLES; i++) {
    sum += analogRead(pin);
    delayMicroseconds(150);
  }
  return (int)(sum / NUM_SAMPLES);
}

void updateOLED() {
  if (!oledReady) return;

  display.clearDisplay();
  display.setTextColor(SSD1306_WHITE);

  int maxVal = 0;
  int maxIdx = 0;
  int activeCount = 0;
  int totalPercent = 0;

  for (int i = 0; i < NUM_FINGERS; i++) {
    totalPercent += fingers[i].bendPercent;
    if (fingers[i].bendPercent >= BEND_THRESHOLD) {
      activeCount++;
    }
    if (fingers[i].bendPercent > maxVal) {
      maxVal = fingers[i].bendPercent;
      maxIdx = i;
    }
  }

  int avgPercent = totalPercent / NUM_FINGERS;

  // ── 1. HOME SCREEN: When hand is resting (< 20% bend) ──
  if (maxVal < BEND_THRESHOLD) {
    display.setTextSize(1);
    display.setCursor(10, 4);
    display.print("DEXTER REHAB GLOVE");
    display.drawLine(0, 14, 128, 14, SSD1306_WHITE);

    display.setTextSize(2);
    display.setCursor(22, 26);
    display.print("RESTING");

    display.setTextSize(1);
    display.setCursor(24, 48);
    display.print("[ HAND READY ]");
  }
  // ── 2. ACTIVE SCREEN: When a finger or fist is bent ──
  else {
    display.setTextSize(1);
    display.setCursor(12, 0);
    display.print("ACTIVE FINGER BEND");
    display.drawLine(0, 10, 128, 10, SSD1306_WHITE);

    // If making a full fist (4 or 5 fingers bent)
    if (activeCount >= 4 || avgPercent >= 50) {
      display.setTextSize(2);
      display.setCursor(14, 18);
      display.print("FULL FIST");

      display.setTextSize(2);
      display.setCursor(38, 36);
      display.printf("%3d %%", avgPercent);

      display.drawRect(0, 54, 128, 8, SSD1306_WHITE);
      int w = map(avgPercent, 0, 100, 0, 124);
      display.fillRect(2, 56, constrain(w, 0, 124), 4, SSD1306_WHITE);
    } 
    // Single finger bending: Show ONLY that finger name & percentage
    else {
      display.setTextSize(2);
      int nameLen = strlen(fingers[maxIdx].name);
      int xPos = (128 - (nameLen * 12)) / 2;
      display.setCursor(xPos < 0 ? 0 : xPos, 18);
      display.printf("%s", fingers[maxIdx].name);

      display.setTextSize(2);
      display.setCursor(38, 36);
      display.printf("%3d %%", maxVal);

      display.drawRect(0, 54, 128, 8, SSD1306_WHITE);
      int w = map(maxVal, 0, 100, 0, 124);
      display.fillRect(2, 56, constrain(w, 0, 124), 4, SSD1306_WHITE);
    }
  }

  display.display();
}

void setup() {
  Serial.begin(115200);
  delay(500);

  // Initialize I2C Bus on GPIO 21 & 22
  Wire.setTimeOut(50);
  Wire.begin(I2C_SDA, I2C_SCL);
  delay(100);

  // Initialize OLED
  if (display.begin(SSD1306_SWITCHCAPVCC, 0x3C, false, false)) {
    oledReady = true;
    display.dim(false); // Max brightness
  }

  // Set ADC 12-bit (0-4095)
  analogReadResolution(12);
  analogSetAttenuation(ADC_11db);

  // ─────────────────────────────────────────────────────────────────
  // 🌟 AUTOMATIC SELF-ZERO CALIBRATION (Takes 2 seconds on boot)
  // ─────────────────────────────────────────────────────────────────
  if (oledReady) {
    display.clearDisplay();
    display.setTextSize(1);
    display.setTextColor(SSD1306_WHITE);
    display.setCursor(8, 14);
    display.println("KEEP HAND FLAT...");
    display.setCursor(12, 28);
    display.println("CALIBRATING ZERO");
    display.drawRect(14, 44, 100, 8, SSD1306_WHITE);
    display.display();
  }

  Serial.println("\n[CALIBRATION] Keep hand flat! Recording 0% baseline...");

  // Collect 50 samples to find the exact resting value of each sensor
  long baselineSum[NUM_FINGERS] = {0};
  for (int sample = 0; sample < 30; sample++) {
    for (int i = 0; i < NUM_FINGERS; i++) {
      baselineSum[i] += readAveragedADC(fingers[i].pin);
    }
    if (oledReady && (sample % 3 == 0)) {
      int barW = map(sample, 0, 30, 0, 96);
      display.fillRect(16, 46, barW, 4, SSD1306_WHITE);
      display.display();
    }
    delay(40);
  }

  // Lock in the baseline as EXACT ZERO (Flat position)
  for (int i = 0; i < NUM_FINGERS; i++) {
    int restingVal = (int)(baselineSum[i] / 30);
    fingers[i].rawFlat = restingVal;
    
    // In voltage dividers, bending drops the voltage by ~400-600 ADC counts
    fingers[i].rawBent = restingVal - 450;
    
    fingers[i].filteredRaw = restingVal;
    fingers[i].currentRaw  = restingVal;
    fingers[i].bendPercent = 0;

    Serial.print("[CALIBRATED] ");
    Serial.print(fingers[i].name);
    Serial.print(" Zero-Flat ADC: ");
    Serial.println(restingVal);
  }

  if (oledReady) {
    display.clearDisplay();
    display.setTextSize(2);
    display.setCursor(20, 24);
    display.println("ZERO SET!");
    display.display();
    delay(800);
  }

  Serial.println("[SYSTEM READY] All fingers reset to 0% bend!\n");
}

void loop() {
  // 1. Read all 5 sensors & calculate bend percentages from calibrated zero
  for (int i = 0; i < NUM_FINGERS; i++) {
    int sample = readAveragedADC(fingers[i].pin);

    fingers[i].filteredRaw = (EMA_ALPHA * sample) + ((1.0 - EMA_ALPHA) * fingers[i].filteredRaw);
    fingers[i].currentRaw = (int)(fingers[i].filteredRaw + 0.5);

    // Calculate bend percentage using the calibrated flat baseline
    int pct = 0;
    int flat = fingers[i].rawFlat;
    int bent = fingers[i].rawBent;

    if (flat != bent) {
      pct = ((flat - fingers[i].currentRaw) * 100) / (flat - bent);
    }

    // Small deadband: ignore tiny 1%-4% resting jitter so it stays clean 0%
    if (pct < 5) pct = 0;

    fingers[i].bendPercent = constrain(pct, 0, 100);
  }

  // 2. Update dynamic OLED display
  updateOLED();

  // 3. Print clean readouts to Serial Monitor
  Serial.print("T: "); Serial.print(fingers[0].bendPercent); Serial.print("% | ");
  Serial.print("I: "); Serial.print(fingers[1].bendPercent); Serial.print("% | ");
  Serial.print("M: "); Serial.print(fingers[2].bendPercent); Serial.print("% | ");
  Serial.print("R: "); Serial.print(fingers[3].bendPercent); Serial.print("% | ");
  Serial.print("L: "); Serial.print(fingers[4].bendPercent); Serial.println("%");

  delay(100); // 10 updates per second
}
