interface WebTextDecoderOptions {
  fatal?: boolean;
  ignoreBOM?: boolean;
}

interface WebTextDecodeOptions {
  stream?: boolean;
}

declare class TextDecoder {
  constructor(label?: string, options?: WebTextDecoderOptions);
  readonly encoding: string;
  readonly fatal: boolean;
  readonly ignoreBOM: boolean;
  decode(input?: Uint8Array | ArrayBuffer | ArrayBufferView, options?: WebTextDecodeOptions): string;
}

declare class TextEncoder {
  readonly encoding: string;
  encode(input?: string): Uint8Array;
}

declare const crypto: {
  subtle: {
    digest(
      algorithm: string,
      data: Uint8Array | ArrayBuffer | ArrayBufferView
    ): Promise<ArrayBuffer>;
  };
};
