import { BleManager } from 'react-native-ble-plx';

const SERVICE_UUID = '3fef7f66-b8a3-4c26-ba26-4aa6442d980b';
const COUNTER_CHARACTERISTIC_UUID = '2807becc-e2e0-464b-aaf4-e6752ec49e79';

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
        this.handlerUpdate = null;
        this.onCountUpdate = null;
        this.connected = false;
        /** Last connected device id (used when disconnect() is called with no argument). */
        this.connectedDeviceId = null;

        this.manager.onStateChange((state) => {
            console.log('Bluetooth State:', state);
        }, true);
    }

    pause() {
        this.isPaused = true;
        this.sendPauseState();
        console.log('Smart Hook Serive: crochet count tracking paused');
    }

    async unpause(peripheralId) {
        this.isPaused = false;
        this.sendPauseState();
        // this.writeCountToDevice(peripheralId, this.stitch_count);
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
                COUNTER_CHARACTERISTIC_UUID,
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

    setupListeners(onCountUpdate) {
        this.onCountUpdate = onCountUpdate;
    }

    async startStreaming(peripheralId) {
        try {
            const device = await this.manager.connectToDevice(peripheralId);
            await device.discoverAllServicesAndCharacteristics();

            if (this.handlerUpdate) {
                this.handlerUpdate.remove();
            }

            this.handlerUpdate = device.monitorCharacteristicForService(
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

            this.manager.startDeviceScan(null, { allowDuplicates: false }, (error, device) => {
                if (settled) return;
                if (error) {
                    settled = true;
                    clearTimeout(timeoutId);
                    this.manager.stopDeviceScan();
                    reject(error);
                    return;
                }

                const name = device.name || device.localName;
                if (name !== 'Smart_Hook') return;

                settled = true;
                clearTimeout(timeoutId);
                this.manager.stopDeviceScan();

                setTimeout(async () => {
                    try {
                        console.log('8. Connecting...');
                        const connected = await device.connect();
                        console.log('9. Connected!');
                        this.connected = true;
                        this.connectedDeviceId = connected.id;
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
        if (this.handlerUpdate) {
            this.handlerUpdate.remove();
            this.handlerUpdate = null;
        }
        await this.manager.cancelDeviceConnection(id).catch(() => {});
        this.connected = false;
        this.connectedDeviceId = null;
    }
}

const smartHookService = new SmartHookService();
export default smartHookService;
