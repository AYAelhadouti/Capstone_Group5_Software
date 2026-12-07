import { BleManager } from 'react-native-ble-plx';

const SERVICE_UUID = '3fef7f66-b8a3-4c26-ba26-4aa6442d980b';
const COUNTER_CHARACTERISTIC_UUID = '2807becc-e2e0-464b-aaf4-e6752ec49e79';
const PAUSE_CHARACTERISTIC_UUID = 'e085e3fb-d793-4edc-8df9-5f8631f24f1d';
const BATTERY_CHARACTERISTIC_UUID = 'b8c9c0b3-3812-4fa6-8fb9-fb8cd2afa1c7';

function base64ToBytes(b64) {
    const bin = atob(b64);
    const out = new Uint8Array(bin.length);
    for (let i = 0; i < bin.length; i++) out[i] = bin.charCodeAt(i);
    return out;
}

function bytesToBase64(bytes) {
    let s = '';
    for (let i = 0; i < bytes.length; i++) s += String.fromCharCode(bytes[i]);
    return btoa(s);
}

class SmartHookService {
    constructor() {
        this.manager = new BleManager();
        this.stitch_count = 0;
        this.isPaused = false;
        this.counterSubscription = null;
        this.batterySubscription = null;
        this.disconnectSubscription = null;
        this.onCountUpdate = null;
        this.onBatteryUpdate = null;
        this.onDisconnect = null;
        this.connected = false;
        this.connectedDeviceId = null;

        this.manager.onStateChange((state) => {
            console.log('Bluetooth State:', state);
        }, true);
    }

    pause() {
        this.isPaused = true;
        this.sendPauseState();
        console.log('Smart Hook Service: crochet count tracking paused');
    }

    async unpause() {
        this.isPaused = false;
        this.sendPauseState();
    }

    async sendPauseState() {
        try {
            const id = this.connectedDeviceId;
            if (!id) {
                return;
            }
            const data = [this.isPaused ? 1 : 0];
            const base64 = bytesToBase64(new Uint8Array(data));
            const device = await this.manager.connectToDevice(id);
            await device.writeCharacteristicWithResponseForService(
                SERVICE_UUID,
                PAUSE_CHARACTERISTIC_UUID,
                base64
            );
            console.log(`Hook state updated: ${this.isPaused ? 'Paused' : 'Running'}`);
        } catch (error) {
            console.error('Failed to send pause flag, ', error);
        }
    }

    parseLittleEndian(bytes) {
        const count = (bytes[0] | (bytes[1] << 8) | (bytes[2] << 16) | (bytes[3] << 24));
        return count >>> 0;
    }

    parseBattery(bytes) {
        return Math.max(0, Math.min(100, bytes[0] ?? 0));
    }

    setupListeners(onCountUpdate, onBatteryUpdate, onDisconnect) {
        this.onCountUpdate = onCountUpdate;
        this.onBatteryUpdate = onBatteryUpdate;
        this.onDisconnect = onDisconnect;
    }

    removeSubscriptions() {
        if (this.counterSubscription) {
            this.counterSubscription.remove();
            this.counterSubscription = null;
        }
        if (this.batterySubscription) {
            this.batterySubscription.remove();
            this.batterySubscription = null;
        }
        if (this.disconnectSubscription) {
            this.disconnectSubscription.remove();
            this.disconnectSubscription = null;
        }
    }

    watchForDisconnect(deviceId) {
        if (this.disconnectSubscription) {
            this.disconnectSubscription.remove();
        }
        this.disconnectSubscription = this.manager.onDeviceDisconnected(deviceId, (error) => {
            console.log('Smart Hook disconnected', error ?? '');
            this.removeSubscriptions();
            this.connected = false;
            this.connectedDeviceId = null;
            this.onDisconnect?.();
        });
    }

    async startBatteryUpdates(device) {
        const handleBattery = (characteristic) => {
            if (!characteristic?.value) return;
            this.onBatteryUpdate?.(this.parseBattery(base64ToBytes(characteristic.value)));
        };

        try {
            handleBattery(await device.readCharacteristicForService(SERVICE_UUID, BATTERY_CHARACTERISTIC_UUID));
        } catch (error) {
            console.log('Error reading battery: ', error);
        }

        if (this.batterySubscription) {
            this.batterySubscription.remove();
        }

        this.batterySubscription = device.monitorCharacteristicForService(
            SERVICE_UUID,
            BATTERY_CHARACTERISTIC_UUID,
            (error, characteristic) => {
                if (error) {
                    console.log('Error on battery notification: ', error);
                    return;
                }
                handleBattery(characteristic);
            }
        );
    }

    async startStreaming(peripheralId) {
        try {
            const device = await this.manager.connectToDevice(peripheralId);
            await device.discoverAllServicesAndCharacteristics();

            if (this.counterSubscription) {
                this.counterSubscription.remove();
            }

            this.counterSubscription = device.monitorCharacteristicForService(
                SERVICE_UUID,
                COUNTER_CHARACTERISTIC_UUID,
                (error, characteristic) => {
                    if (error) {
                        console.log('Error on counter notification: ', error);
                        return;
                    }
                    if (!characteristic?.value || this.isPaused) return;
                    const bytes = base64ToBytes(characteristic.value);
                    const newCount = this.parseLittleEndian(bytes);
                    if (newCount !== this.stitch_count) {
                        this.stitch_count = newCount;
                        this.onCountUpdate?.(this.stitch_count);
                    }
                }
            );

            console.log('Notifications started for counter updates');

            await this.startBatteryUpdates(device);
        } catch (error) {
            console.log('Error enabling notifications: ', error);
        }
    }

    async writeCountToDevice(peripheralId, newCount) {
        try {
            const data = [(newCount & 0xFF), (newCount >> 8 & 0xFF), (newCount >> 16 & 0xFF), (newCount >> 24 & 0xFF)];
            const base64 = bytesToBase64(new Uint8Array(data));
            const device = await this.manager.connectToDevice(peripheralId);
            await device.writeCharacteristicWithResponseForService(
                SERVICE_UUID,
                COUNTER_CHARACTERISTIC_UUID,
                base64
            );
            this.stitch_count = newCount;
            console.log('Count updated on smart hook device: ', newCount);
        } catch (error) {
            console.error('Failed to sync count to smart hook device', error);
        }
    }

    async findAndConnect() {
        console.log('1. findAndConnect called');

        await this.manager.stopDeviceScan().catch(() => {});

        let settled = false;

        return new Promise((resolve, reject) => {
            const timeoutId = setTimeout(() => {
                if (settled) return;
                settled = true;
                this.manager.stopDeviceScan();
                reject(new Error('Device not found'));
            }, 15000);

            this.manager.startDeviceScan([SERVICE_UUID], { allowDuplicates: false }, (error, device) => {
                if (settled) return;
                if (error) {
                    settled = true;
                    clearTimeout(timeoutId);
                    this.manager.stopDeviceScan();
                    reject(error);
                    return;
                }
                if (!device) return;

                settled = true;
                clearTimeout(timeoutId);
                this.manager.stopDeviceScan();

                setTimeout(async () => {
                    try {
                        console.log('8. Connecting...');
                        const connected = await device.connect();
                        await connected.discoverAllServicesAndCharacteristics();
                        console.log('9. Connected!');
                        this.connected = true;
                        this.connectedDeviceId = connected.id;
                        this.watchForDisconnect(connected.id);
                        resolve(connected.id);
                    } catch (err) {
                        console.error('10. Connection failed:', err);
                        reject(err);
                    }
                }, 500);
            });
        });
    }

    async disconnect(deviceId) {
        const id = deviceId ?? this.connectedDeviceId;
        if (!id) return;
        this.removeSubscriptions();
        await this.manager.cancelDeviceConnection(id).catch(() => {});
        this.connected = false;
        this.connectedDeviceId = null;
    }
}

const smartHookService = new SmartHookService();
export default smartHookService;
