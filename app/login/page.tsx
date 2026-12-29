import { LinkEntry } from "@/components/v2/access/link-entry"
import { PinPad } from "@/components/v2/access/pin-pad"
import { BrandIcon } from "@/components/v2/brand/brand-icon"

export default function LoginPage() {
  return (
    // No celular o cartão fica no alto para o teclado não cobrir o PIN.
    <div className="grid min-h-dvh place-items-center px-4 max-md:items-start max-md:pt-[calc(var(--safe-t)+4rem)]">
      <div className="surface-2 flex w-full max-w-sm flex-col items-center gap-6 rounded-xl p-6 md:gap-8 md:p-10">
        <div className="flex flex-col items-center gap-2 text-center">
          <BrandIcon className="size-10" />
          <h1 className="font-display text-2xl font-semibold tracking-tight">Zera</h1>
        </div>
        <PinPad />
        <LinkEntry />
      </div>
    </div>
  )
}
