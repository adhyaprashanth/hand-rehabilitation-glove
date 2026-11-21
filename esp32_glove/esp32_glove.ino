/*
 * ============================================================================
 * 🧤 Smart Hand Rehabilitation Glove — Final Production Firmware
 * Features:
 *   - USB Powered (no battery required)
 *   - 0.96" I2C OLED Display (Real-time live bend percentages)
 *   - 5-Finger Analog Flex Sensors (Thumb, Index, Middle, Ring, Little)
 *   - Hardware Noise Filtering (Oversampling + EMA Filter)
 *   - Web Dashboard Streaming (115200 baud JSON)
 * ============================================================================
 */

#include <Wire.h>
#include <Adafruit_GFX.h>
#include <Adafruit_SSD1306.h>

// ========================== OLED CONFIGURATION ==========================
#define SCREEN_WIDTH 128
#define SCREEN_HEIGHT 64
#define OLED_RESET    -1

Adafruit_SSD1306 display(SCREEN_WIDTH, SCREEN_HEIGHT, &Wire, OLED_RESET);
bool oledReady = false;

// I2C Pins on ESP32
#define I2C_SDA  21   // OLED SDA -> GPIO 21
#define I2C_SCL  22   // OLED SCK / SCL -> GPIO 22

// ========================== SENSOR PIN DEFINITIONS ==========================
#define PIN_THUMB   34   // Labeled 34
#define PIN_INDEX   35   // Labeled 35
#define PIN_MIDDLE  32   // Labeled 32
#define PIN_RING    33   // Labeled 33
#define PIN_LITTLE  36   // Labeled VP on board

#define NUM_FINGERS 5
const int NUM_SAMPLES = 25;       // Multi-sample average to eliminate jitter
const float EMA_ALPHA = 0.25;     // Smooth filter factor (0.0 to 1.0)

struct FingerSensor {
  const char* id;
  const char* name;
  const char* label;
  int pin;
  int rawFlat;         // Calibrated straight value (~1000)
  int rawBent;         // Calibrated fully bent value (~500)
  float filteredRaw;
  int currentRaw;
  int bendPercent;     // 0 - 100%
};

FingerSensor fingers[NUM_FINGERS] = {
  { "thumb",  "Thumb ", "T", PIN_THUMB,  1000, 500, 1000.0, 1000, 0 },
  { "index",  "Index ", "I", PIN_INDEX,  1000, 500, 1000.0, 1000, 0 },
  { "middle", "Middle", "M", PIN_MIDDLE, 1000, 500, 1000.0, 1000, 0 },
  { "ring",   "Ring  ", "R", PIN_RING,   1000, 500, 1000.0, 1000, 0 },
  { "little", "Little", "L", PIN_LITTLE, 1000, 500, 1000.0, 1000, 0 }
};

/**
 * Multi-sample ADC read with capacitor settling delay
 */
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

/**
 * Render all 5 finger bend percentages onto the OLED
 */
void updateOLED(int avgPct) {
  if (!oledReady) return;

  display.clearDisplay();

  // 1. Header
  display.setTextSize(1);
  display.setTextColor(SSD1306_WHITE);
  display.setCursor(0, 0);
  display.print("DEXTER REHAB GLOVE");
  display.drawLine(0, 9, 128, 9, SSD1306_WHITE);

  // 2. Individual Finger Percentages
  // Row 1: Thumb & Index
  display.setCursor(0, 13);
  display.printf("Thumb : %3d%%", fingers[0].bendPercent);
  display.setCursor(72, 13);
  display.printf("Idx: %3d%%", fingers[1].bendPercent);

  // Row 2: Middle & Ring
  display.setCursor(0, 24);
  display.printf("Middle: %3d%%", fingers[2].bendPercent);
  display.setCursor(72, 24);
  display.printf("Rng: %3d%%", fingers[3].bendPercent);

  // Row 3: Little & Average
  display.setCursor(0, 35);
  display.printf("Little: %3d%%", fingers[4].bendPercent);
  display.setCursor(72, 35);
  display.printf("AVG: %3d%%", avgPct);

  // 3. Status Line
  display.setCursor(0, 48);
  if (avgPct >= 60) {
    display.print("STATE: BENDING (FIST)");
  } else if (avgPct <= 20) {
    display.print("STATE: RESTING (OPEN)");
  } else {
    display.print("STATE: ACTIVE MOTOR");
  }

  // 4. Visual Progress Bar at bottom
  display.drawRect(0, 58, 128, 6, SSD1306_WHITE);
  int fillW = map(avgPct, 0, 100, 0, 124);
  fillW = constrain(fillW, 0, 124);
  display.fillRect(2, 60, fillW, 2, SSD1306_WHITE);

  display.display();
}

void setup() {
  Serial.begin(115200);
  delay(600);

  // 1. Initialize I2C Bus on GPIO 21 (SDA) and GPIO 22 (SCL)
  Wire.setTimeOut(50);
  Wire.begin(I2C_SDA, I2C_SCL);
  delay(100);

  // 2. Initialize OLED at 0x3C
  if (display.begin(SSD1306_SWITCHCAPVCC, 0x3C, false, false)) {
    oledReady = true;
    display.dim(false); // Max brightness

    display.clearDisplay();
    display.setTextSize(1);
    display.setTextColor(SSD1306_WHITE);
    display.setCursor(16, 20);
    display.println("REHAB GLOVE READY");
    display.setCursor(25, 36);
    display.println("CALIBRATING...");
    display.display();
    delay(1200);
  } else {
    // Alternate address fallback
    if (display.begin(SSD1306_SWITCHCAPVCC, 0x3D, false, false)) {
      oledReady = true;
      display.dim(false);
    }
  }

  // 3. Configure ESP32 ADC
  analogReadResolution(12);       // 0 to 4095
  analogSetAttenuation(ADC_11db); // 0 to 3.3V

  // 4. Seed initial sensor filter values
  for (int i = 0; i < NUM_FINGERS; i++) {
    int initial = readAveragedADC(fingers[i].pin);
    fingers[i].filteredRaw = initial;
    fingers[i].currentRaw = initial;
  }

  Serial.println("{\"status\":\"ESP32 Hand Glove Initialized\"}");
}

void loop() {
  int totalPercent = 0;

  // 1. Read all 5 sensors & compute bend percentages
  for (int i = 0; i < NUM_FINGERS; i++) {
    int sample = readAveragedADC(fingers[i].pin);

    // Exponential Moving Average (EMA) filter for smooth readings
    fingers[i].filteredRaw = (EMA_ALPHA * sample) + ((1.0 - EMA_ALPHA) * fingers[i].filteredRaw);
    fingers[i].currentRaw = (int)(fingers[i].filteredRaw + 0.5);

    // Calculate bend percentage using flat and bent limits
    int pct = map(fingers[i].currentRaw, fingers[i].rawFlat, fingers[i].rawBent, 0, 100);
    fingers[i].bendPercent = constrain(pct, 0, 100);

    totalPercent += fingers[i].bendPercent;
  }

  int avgPercent = totalPercent / NUM_FINGERS;

  // 2. Refresh the OLED Display
  updateOLED(avgPercent);

  // 3. Output to Serial Monitor (Both clean readout and JSON for web dashboard)
  Serial.print("{\"thumb\":{\"raw\":");
  Serial.print(fingers[0].currentRaw);
  Serial.print(",\"pct\":");
  Serial.print(fingers[0].bendPercent);

  Serial.print("},\"index\":{\"raw\":");
  Serial.print(fingers[1].currentRaw);
  Serial.print(",\"pct\":");
  Serial.print(fingers[1].bendPercent);

  Serial.print("},\"middle\":{\"raw\":");
  Serial.print(fingers[2].currentRaw);
  Serial.print(",\"pct\":");
  Serial.print(fingers[2].bendPercent);

  Serial.print("},\"ring\":{\"raw\":");
  Serial.print(fingers[3].currentRaw);
  Serial.print(",\"pct\":");
  Serial.print(fingers[3].bendPercent);

  Serial.print("},\"little\":{\"raw\":");
  Serial.print(fingers[4].currentRaw);
  Serial.print(",\"pct\":");
  Serial.print(fingers[4].bendPercent);
  Serial.println("}}");

  delay(100); // 10 updates per second
}
