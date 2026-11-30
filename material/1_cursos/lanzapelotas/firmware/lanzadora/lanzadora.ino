// Lanzadora de squash de dos ruedas. Arduino Nano + 2 x BTS7960 + servo MG996R.
#include <Servo.h>

const byte PIN_ARRIBA = 5, PIN_ABAJO = 6;   // RPWM de cada driver (LPWM a GND, R_EN y L_EN a 5 V)
const byte PIN_SERVO = 9, PIN_BOTON = 2, PIN_PITO = 8;
const byte POT_VEL = A0, POT_EFECTO = A1, POT_INTERVALO = A2;

// Ajuste con tacometro: PWM_MAX no debe pasar de las rpm seguras de SU rueda (6000 rpm = 31 m/s de borde).
const int PWM_MIN = 45, PWM_MAX = 155;
const int SERVO_TOLVA = 0, SERVO_RAMPA = 180;   // corrija si su servo no llega
const unsigned long T_ARRANQUE = 3000, T_PITO = 150, T_AVISO = 600, T_SOLTAR = 600;
const int MAX_PELOTAS = 60;                     // se detiene solo

Servo servo;
enum Estado { PARADO, ARRANCANDO, ESPERANDO, SOLTANDO };
Estado estado = PARADO;
unsigned long t0 = 0, tRampa = 0, tBoton = 0;
int pwmA = 0, pwmB = 0, lanzadas = 0;
bool botonAntes = HIGH;

void cambiar(Estado e) { estado = e; t0 = millis(); }

// Mezcla velocidad y efecto. Efecto -1 = cortado (abajo mas rapido), +1 = liftado.
void objetivo(int &a, int &b) {
  float vel = map(analogRead(POT_VEL), 0, 1023, PWM_MIN, PWM_MAX);
  float ef = (analogRead(POT_EFECTO) - 512) / 512.0;
  if (fabs(ef) < 0.08) ef = 0;
  a = constrain((int)(vel * (1 + 0.25 * ef)), 0, PWM_MAX);
  b = constrain((int)(vel * (1 - 0.25 * ef)), 0, PWM_MAX);
}

void motores() {
  if (millis() - tRampa < 20) return;           // rampa: limita la corriente de arranque
  tRampa = millis();
  int a = 0, b = 0;
  if (estado != PARADO) objetivo(a, b);
  pwmA += constrain(a - pwmA, -3, 2);
  pwmB += constrain(b - pwmB, -3, 2);
  analogWrite(PIN_ARRIBA, pwmA);
  analogWrite(PIN_ABAJO, pwmB);
}

void setup() {
  pinMode(PIN_ARRIBA, OUTPUT); pinMode(PIN_ABAJO, OUTPUT);
  analogWrite(PIN_ARRIBA, 0); analogWrite(PIN_ABAJO, 0);
  pinMode(PIN_BOTON, INPUT_PULLUP); pinMode(PIN_PITO, OUTPUT);
  servo.write(SERVO_TOLVA); servo.attach(PIN_SERVO);
  botonAntes = digitalRead(PIN_BOTON);          // un boton ya hundido no arranca la maquina
}

void loop() {
  bool boton = digitalRead(PIN_BOTON);
  if (boton != botonAntes && millis() - tBoton > 50) {
    tBoton = millis();
    botonAntes = boton;
    if (boton == LOW) {
      if (estado == PARADO) { lanzadas = 0; cambiar(ARRANCANDO); }
      else { cambiar(PARADO); servo.write(SERVO_TOLVA); digitalWrite(PIN_PITO, LOW); }
    }
  }
  motores();

  unsigned long dt = millis() - t0;
  unsigned long intervalo = map(analogRead(POT_INTERVALO), 0, 1023, 2000, 10000);
  switch (estado) {
    case ARRANCANDO:
      if (dt >= T_ARRANQUE) cambiar(ESPERANDO);
      break;
    case ESPERANDO:                             // pitido T_AVISO ms antes de soltar
      digitalWrite(PIN_PITO, dt + T_AVISO >= intervalo - T_SOLTAR && dt + T_AVISO < intervalo - T_SOLTAR + T_PITO);
      if (dt >= intervalo - T_SOLTAR) { digitalWrite(PIN_PITO, LOW); servo.write(SERVO_RAMPA); cambiar(SOLTANDO); }
      break;
    case SOLTANDO:
      if (dt >= T_SOLTAR) {
        servo.write(SERVO_TOLVA);
        cambiar(++lanzadas >= MAX_PELOTAS ? PARADO : ESPERANDO);
      }
      break;
    default:
      break;
  }
}
