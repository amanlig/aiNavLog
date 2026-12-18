# Engine and DataHub Pro simulations

Open [index.html](index.html) in a browser. The single file works offline.
Select a preset or adjust a sender. Try disconnecting oil pressure, then
disconnecting the simulated NMEA link. Switch the DataHub input to independent
test data to exercise the second component without the first.

## Two components

1. **Engine network** converts synthetic tachometer frequency and resistances
   into engine instance 0 messages at simulated source address 35. The assumed
   curves are 6 pulses per revolution, 10 + 0.3 × kPa ohms for oil pressure
   and 240 − 1.5 × °C ohms for temperature. These are arbitrary test curves.
   Hours start at 1250 and advance with tachometer pulses. PGN 127488 carries
   speed at 10 Hz. PGN 127489 carries pressure, oil and coolant temperatures
   and hours every 500 ms, split into four fast-packet frames.
2. **DataHub Pro preview** decodes a snapshot of the latest five frames, or
   a separate fixed 1450 rpm fixture. The tracking preview shows a subset
   of documented fields. The independent synthetic GPS fix illustrates
   a GLL sentence on the local feed. No engine sentences are assumed.
   Disconnecting the engine link leaves the independent GPS source available.

Time advances in 100 ms simulated steps. Pause stops the clock. Manual changes
refresh the frame snapshot immediately. The JSON export contains up to 600
snapshots, including repeated slow frames, rather than a bus traffic capture.
There is no physical interface, hardware calibration, cloud API, network
server, SQLite write or installed app integration. Presets do not define
safe operating ranges. No manufacturer firmware or alarm logic is emulated.

Run `node simulation/engine/test.cjs` from the project root to exercise the
two scripts in separate JavaScript contexts.

## Reference material

- [Actisense EMU-1 sender support](https://actisense.com/news/the-basics-of-your-emu-1-engine-monitoring-unit/)
- [CANboat community PGN definitions](https://canboat.github.io/canboat/canboat.html)
- [PredictWind tracking fields](https://help.predictwind.com/en/articles/13035161-gps-tracking-overview)
- [PredictWind local conversions](https://help.predictwind.com/en/articles/12824247-datahub-pro-list-of-nmea2000-data-broadcast-as-nmea0183-over-wi-fi-and-a-lan-connection)
