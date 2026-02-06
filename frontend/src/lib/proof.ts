import { hash } from 'starknet';

/**
 * Super-robust Hex converter.
 */
export function safeHex(val: unknown): string {
  try {
    if (val === undefined || val === null || val === "") return "0x0";
    const bi = BigInt(val as string | number | bigint);
    return "0x" + bi.toString(16);
  } catch {
    return "0x0";
  }
}

/**
 * Official Circom Poseidon BN254 implementation.
 */
export async function poseidonBN254(inputs: (string | bigint | number)[]): Promise<string> {
  const p = await import('poseidon-lite');
  const bigintInputs = inputs.map(i => BigInt(safeHex(i)));
  
  const maybeDefault = p as any;
  const poseidonModule = maybeDefault.default || maybeDefault;

  const hashFunc = poseidonModule[`poseidon${inputs.length}`];
  if (!hashFunc) throw new Error(`poseidon-lite does not support ${inputs.length} inputs.`);
  return hashFunc(bigintInputs).toString();
}

/**
 * Master Seed derivation.
 */
export function deriveMasterSeed(publicKey: string | undefined): string {
  if (!publicKey) return "0x0";
  const DOMAIN_SEPARATOR = "ZKPay_v1_MasterSeed";
  const domainHash = hash.starknetKeccak(DOMAIN_SEPARATOR);
  const masterSeed = hash.computePedersenHash(BigInt(safeHex(publicKey)), BigInt(safeHex(domainHash)));
  return safeHex(masterSeed);
}

export interface ZKProofResult {
  proof: SnarkJsGroth16Proof;
  publicInputs: string[];
}

type SnarkJsGroth16Proof = {
  pi_a: [string, string, string];
  pi_b: [[string, string], [string, string], [string, string]];
  pi_c: [string, string, string];
};

type SnarkJsModule = {
  groth16: {
    fullProve: (
      input: Record<string, string>,
      wasmPath: string,
      zkeyPath: string
    ) => Promise<{ proof: SnarkJsGroth16Proof; publicSignals: string[] }>;
  };
};

export async function generateShieldedWithdrawProof(
  secret: string,
  amount: bigint,
  recipient: string,
  commitment: string,
  nullifier: string,
  callbackTarget: string = "0x0",
  callbackSelector: string = "0x0",
  callbackArgsHash: string = "0x0"
): Promise<ZKProofResult> {
  if (typeof window === 'undefined') throw new Error("ZK Proving only works in browser.");
  const snarkjs = (await import('snarkjs')) as unknown as SnarkJsModule;

  const inputs = {
    secret: BigInt(safeHex(secret)).toString(),
    amount: amount.toString(),
    recipient: BigInt(safeHex(recipient)).toString(),
    commitment: BigInt(safeHex(commitment)).toString(),
    nullifier: BigInt(safeHex(nullifier)).toString(),
    callbackTarget: BigInt(safeHex(callbackTarget)).toString(),
    callbackSelector: BigInt(safeHex(callbackSelector)).toString(),
    callbackArgsHash: BigInt(safeHex(callbackArgsHash)).toString(),
  };

  const { proof, publicSignals } = await snarkjs.groth16.fullProve(
    inputs,
    "/circuits/shielded_pool.wasm",
    "/circuits/shielded_pool.zkey"
  );

  return { proof, publicInputs: publicSignals };
}

export async function formatGroth16ProofForStarknet(proof: SnarkJsGroth16Proof, publicInputs: string[]): Promise<string[]> {
  const { getGroth16CallData, CurveId, init } = (await import('garaga')) as any;
  await init();

  const vk = await fetch("/circuits/verification_key.json").then(res => res.json());

  const curveId = CurveId.BN254;
  const g1 = (p: string[]) => ({ x: BigInt(p[0]), y: BigInt(p[1]), curveId });
  const g2 = (p: string[][]) => ({ 
    x: [BigInt(p[0][0]), BigInt(p[0][1])], 
    y: [BigInt(p[1][0]), BigInt(p[1][1])], 
    curveId 
  });

  const garagaProof = {
    a: g1(proof.pi_a),
    b: g2(proof.pi_b),
    c: g1(proof.pi_c),
    publicInputs: publicInputs.map(i => BigInt(i)),
  };

  const garagaVk = {
    alpha: g1(vk.vk_alpha_1),
    beta: g2(vk.vk_beta_2),
    gamma: g2(vk.vk_gamma_2),
    delta: g2(vk.vk_delta_2),
    ic: vk.IC.map((p: string[]) => g1(p)),
  };

  // getGroth16CallData returns the full calldata including the length prefix
  const fullCalldata = getGroth16CallData(garagaProof, garagaVk, curveId);
  
  return fullCalldata.map((c: bigint) => safeHex(c));
}
