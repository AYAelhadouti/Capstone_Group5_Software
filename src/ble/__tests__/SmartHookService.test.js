jest.mock('react-native-ble-plx', () => ({
  BleManager: jest.fn(),
}));

function makeManager(overrides = {}) {
  return {
    onStateChange: jest.fn(),
    stopDeviceScan: jest.fn().mockResolvedValue(undefined),
    startDeviceScan: jest.fn(),
    connectToDevice: jest.fn(),
    writeCharacteristicWithResponseForService: jest.fn().mockResolvedValue(undefined),
    cancelDeviceConnection: jest.fn().mockResolvedValue(undefined),
    onDeviceDisconnected: jest.fn(() => ({ remove: jest.fn() })),
    ...overrides,
  };
}

function loadService(managerOverrides) {
  jest.resetModules();
  const mgr = makeManager(managerOverrides);
  require('react-native-ble-plx').BleManager.mockImplementation(() => mgr);
  const smartHookService = require('../SmartHookService').default;
  return { smartHookService, mgr };
}

describe('SmartHookService', () => {
  afterEach(() => {
    jest.useRealTimers();
  });

  test('parseLittleEndian reads uint32 little-endian', () => {
    const { smartHookService } = loadService();
    expect(smartHookService.parseLittleEndian(new Uint8Array([0x78, 0x56, 0x34, 0x12]))).toBe(0x12345678);
    expect(smartHookService.parseLittleEndian(new Uint8Array([4, 0, 0, 0]))).toBe(4);
  });

  test('findAndConnect scans for the Smart Hook service UUID and connects to the match', async () => {
    jest.useFakeTimers();
    const { smartHookService, mgr } = loadService();

    const connectedDevice = {
      id: 'hook-uuid-1',
      discoverAllServicesAndCharacteristics: jest.fn().mockResolvedValue(undefined),
    };
    const mockDevice = {
      name: 'Smart_Hook',
      localName: null,
      id: 'hook-uuid-1',
      connect: jest.fn().mockResolvedValue(connectedDevice),
    };

    mgr.startDeviceScan.mockImplementation((_uuid, _opts, listener) => {
      listener(null, mockDevice);
    });

    const p = smartHookService.findAndConnect();
    await jest.runAllTimersAsync();
    await expect(p).resolves.toBe('hook-uuid-1');

    expect(mgr.startDeviceScan).toHaveBeenCalledWith(
      ['3fef7f66-b8a3-4c26-ba26-4aa6442d980b'],
      expect.any(Object),
      expect.any(Function)
    );
    expect(mgr.stopDeviceScan).toHaveBeenCalled();
    expect(mockDevice.connect).toHaveBeenCalled();
    expect(connectedDevice.discoverAllServicesAndCharacteristics).toHaveBeenCalled();
    expect(smartHookService.connected).toBe(true);
    expect(smartHookService.connectedDeviceId).toBe('hook-uuid-1');
  });

  test('findAndConnect connects to a device that advertises the service even without a name', async () => {
    jest.useFakeTimers();
    const { smartHookService, mgr } = loadService();

    const connectedDevice = {
      id: 'id-2',
      discoverAllServicesAndCharacteristics: jest.fn().mockResolvedValue(undefined),
    };
    const mockDevice = {
      name: null,
      localName: null,
      connect: jest.fn().mockResolvedValue(connectedDevice),
    };

    mgr.startDeviceScan.mockImplementation((_u, _o, listener) => {
      listener(null, mockDevice);
    });

    const p = smartHookService.findAndConnect();
    await jest.runAllTimersAsync();
    await expect(p).resolves.toBe('id-2');
  });

  test('findAndConnect rejects after timeout when no matching device', async () => {
    jest.useFakeTimers();
    const { smartHookService, mgr } = loadService();

    mgr.startDeviceScan.mockImplementation(() => {});

    const p = smartHookService.findAndConnect();
    const assertRejected = expect(p).rejects.toThrow('Device not found');
    await jest.advanceTimersByTimeAsync(15000);
    await assertRejected;
    expect(mgr.stopDeviceScan).toHaveBeenCalled();
  });

  test('findAndConnect rejects when scan reports an error', async () => {
    const { smartHookService, mgr } = loadService();
    const scanErr = new Error('Bluetooth powered off');
    mgr.startDeviceScan.mockImplementation((_u, _o, listener) => {
      listener(scanErr, null);
    });

    await expect(smartHookService.findAndConnect()).rejects.toThrow('Bluetooth powered off');
    expect(mgr.stopDeviceScan).toHaveBeenCalled();
  });

  test('unexpected disconnect clears state and calls onDisconnect', async () => {
    jest.useFakeTimers();
    const { smartHookService, mgr } = loadService();
    const handler = { remove: jest.fn() };
    const connectedDevice = {
      id: 'hook-1',
      discoverAllServicesAndCharacteristics: jest.fn().mockResolvedValue(undefined),
      monitorCharacteristicForService: jest.fn(() => handler),
      readCharacteristicForService: jest.fn().mockResolvedValue({ value: null }),
    };
    mgr.connectToDevice.mockResolvedValue(connectedDevice);
    mgr.startDeviceScan.mockImplementation((_u, _o, listener) => {
      listener(null, { connect: jest.fn().mockResolvedValue(connectedDevice) });
    });

    const onDisconnect = jest.fn();
    smartHookService.setupListeners(jest.fn(), jest.fn(), onDisconnect);

    const p = smartHookService.findAndConnect();
    await jest.runAllTimersAsync();
    await p;
    await smartHookService.startStreaming('hook-1');

    expect(mgr.onDeviceDisconnected).toHaveBeenCalledWith('hook-1', expect.any(Function));
    const fireDisconnect = mgr.onDeviceDisconnected.mock.calls[0][1];
    fireDisconnect(null, connectedDevice);

    expect(onDisconnect).toHaveBeenCalledTimes(1);
    expect(handler.remove).toHaveBeenCalled();
    expect(smartHookService.counterSubscription).toBeNull();
    expect(smartHookService.batterySubscription).toBeNull();
    expect(smartHookService.connected).toBe(false);
    expect(smartHookService.connectedDeviceId).toBeNull();
  });

  test('manual disconnect stops watching so onDisconnect is not called', async () => {
    jest.useFakeTimers();
    const disconnectWatch = { remove: jest.fn() };
    const { smartHookService, mgr } = loadService({
      onDeviceDisconnected: jest.fn(() => disconnectWatch),
    });
    const connectedDevice = {
      id: 'hook-1',
      discoverAllServicesAndCharacteristics: jest.fn().mockResolvedValue(undefined),
    };
    mgr.startDeviceScan.mockImplementation((_u, _o, listener) => {
      listener(null, { connect: jest.fn().mockResolvedValue(connectedDevice) });
    });

    const onDisconnect = jest.fn();
    smartHookService.setupListeners(jest.fn(), jest.fn(), onDisconnect);

    const p = smartHookService.findAndConnect();
    await jest.runAllTimersAsync();
    await p;
    await smartHookService.disconnect();

    expect(disconnectWatch.remove).toHaveBeenCalled();
    expect(onDisconnect).not.toHaveBeenCalled();
  });

  test('disconnect cancels connection and clears monitor + connectedDeviceId', async () => {
    const handler = { remove: jest.fn() };
    const mockDevice = {
      discoverAllServicesAndCharacteristics: jest.fn().mockResolvedValue(undefined),
      monitorCharacteristicForService: jest.fn(() => handler),
    };

    const { smartHookService, mgr } = loadService();
    mgr.connectToDevice.mockResolvedValue(mockDevice);

    await smartHookService.startStreaming('peripheral-9');
    smartHookService.connectedDeviceId = 'peripheral-9';

    await smartHookService.disconnect();

    expect(handler.remove).toHaveBeenCalled();
    expect(mgr.cancelDeviceConnection).toHaveBeenCalledWith('peripheral-9');
    expect(smartHookService.connected).toBe(false);
    expect(smartHookService.connectedDeviceId).toBeNull();
  });

  test('notification updates stitch_count and calls onCountUpdate when not paused', async () => {
    const handler = { remove: jest.fn() };
    const mockDevice = {
      discoverAllServicesAndCharacteristics: jest.fn().mockResolvedValue(undefined),
      monitorCharacteristicForService: jest.fn(() => handler),
    };

    const { smartHookService, mgr } = loadService();
    mgr.connectToDevice.mockResolvedValue(mockDevice);

    const onCountUpdate = jest.fn();
    smartHookService.setupListeners(onCountUpdate);
    smartHookService.isPaused = false;

    await smartHookService.startStreaming('p1');

    const notifyCb = mockDevice.monitorCharacteristicForService.mock.calls[0][2];
    const b64 = Buffer.from([7, 0, 0, 0]).toString('base64');
    notifyCb(null, { value: b64 });

    expect(smartHookService.stitch_count).toBe(7);
    expect(onCountUpdate).toHaveBeenCalledWith(7);
  });

  test('notification is ignored while paused', async () => {
    const handler = { remove: jest.fn() };
    const mockDevice = {
      discoverAllServicesAndCharacteristics: jest.fn().mockResolvedValue(undefined),
      monitorCharacteristicForService: jest.fn(() => handler),
    };

    const { smartHookService, mgr } = loadService();
    mgr.connectToDevice.mockResolvedValue(mockDevice);
    smartHookService.setupListeners(jest.fn());
    smartHookService.isPaused = true;
    smartHookService.stitch_count = 0;

    await smartHookService.startStreaming('p1');
    const notifyCb = mockDevice.monitorCharacteristicForService.mock.calls[0][2];
    notifyCb(null, { value: Buffer.from([99, 0, 0, 0]).toString('base64') });

    expect(smartHookService.stitch_count).toBe(0);
  });

  test('writeCountToDevice connects and writes little-endian count', async () => {
    const mockDevice = {
      writeCharacteristicWithResponseForService: jest.fn().mockResolvedValue(undefined),
    };
    const { smartHookService, mgr } = loadService();
    mgr.connectToDevice.mockResolvedValue(mockDevice);

    await smartHookService.writeCountToDevice('dev-a', 0x01020304);

    expect(mgr.connectToDevice).toHaveBeenCalledWith('dev-a');
    expect(mockDevice.writeCharacteristicWithResponseForService).toHaveBeenCalled();
    const [, , base64Payload] = mockDevice.writeCharacteristicWithResponseForService.mock.calls[0];
    const bytes = Buffer.from(base64Payload, 'base64');
    expect(Array.from(bytes)).toEqual([4, 3, 2, 1]);
  });

  test('resuming: the saved count written to the hook is not reported back as new stitches', async () => {
    const handler = { remove: jest.fn() };
    const mockDevice = {
      discoverAllServicesAndCharacteristics: jest.fn().mockResolvedValue(undefined),
      monitorCharacteristicForService: jest.fn(() => handler),
      writeCharacteristicWithResponseForService: jest.fn().mockResolvedValue(undefined),
    };
    const { smartHookService, mgr } = loadService();
    mgr.connectToDevice.mockResolvedValue(mockDevice);

    const onCountUpdate = jest.fn();
    smartHookService.setupListeners(onCountUpdate);

    await smartHookService.writeCountToDevice('p1', 50);
    expect(smartHookService.stitch_count).toBe(50);

    await smartHookService.startStreaming('p1');
    const notifyCb = mockDevice.monitorCharacteristicForService.mock.calls[0][2];

    notifyCb(null, { value: Buffer.from([50, 0, 0, 0]).toString('base64') });
    expect(onCountUpdate).not.toHaveBeenCalled();

    notifyCb(null, { value: Buffer.from([51, 0, 0, 0]).toString('base64') });
    expect(onCountUpdate).toHaveBeenCalledWith(51);
  });

  test('pause and unpause write 01 and 00 to the pause characteristic', async () => {
    const mockDevice = {
      writeCharacteristicWithResponseForService: jest.fn().mockResolvedValue(undefined),
    };
    const { smartHookService, mgr } = loadService();
    mgr.connectToDevice.mockResolvedValue(mockDevice);
    smartHookService.connectedDeviceId = 'dev-p';

    smartHookService.pause();
    await new Promise((r) => setImmediate(r));
    await smartHookService.unpause('dev-p');
    await new Promise((r) => setImmediate(r));

    const calls = mockDevice.writeCharacteristicWithResponseForService.mock.calls;
    expect(calls).toHaveLength(2);
    for (const [service, characteristic] of calls) {
      expect(service).toBe('3fef7f66-b8a3-4c26-ba26-4aa6442d980b');
      expect(characteristic).toBe('e085e3fb-d793-4edc-8df9-5f8631f24f1d');
    }
    expect(Array.from(Buffer.from(calls[0][2], 'base64'))).toEqual([1]);
    expect(Array.from(Buffer.from(calls[1][2], 'base64'))).toEqual([0]);
  });

  test('battery level is read on connect and updated from notifications', async () => {
    const handler = { remove: jest.fn() };
    const mockDevice = {
      discoverAllServicesAndCharacteristics: jest.fn().mockResolvedValue(undefined),
      monitorCharacteristicForService: jest.fn(() => handler),
      readCharacteristicForService: jest.fn().mockResolvedValue({
        value: Buffer.from([80]).toString('base64'),
      }),
    };

    const { smartHookService, mgr } = loadService();
    mgr.connectToDevice.mockResolvedValue(mockDevice);

    const onBatteryUpdate = jest.fn();
    smartHookService.setupListeners(jest.fn(), onBatteryUpdate);

    await smartHookService.startStreaming('p1');

    expect(mockDevice.readCharacteristicForService).toHaveBeenCalledWith(
      '3fef7f66-b8a3-4c26-ba26-4aa6442d980b',
      'b8c9c0b3-3812-4fa6-8fb9-fb8cd2afa1c7'
    );
    expect(onBatteryUpdate).toHaveBeenCalledWith(80);

    const batteryCall = mockDevice.monitorCharacteristicForService.mock.calls.find(
      ([, characteristic]) => characteristic === 'b8c9c0b3-3812-4fa6-8fb9-fb8cd2afa1c7'
    );
    batteryCall[2](null, { value: Buffer.from([42]).toString('base64') });

    expect(onBatteryUpdate).toHaveBeenLastCalledWith(42);
  });
});
