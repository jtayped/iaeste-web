import { ChevronRight } from "lucide-react";

/**
 * How a contact is counted, next to the numbers it explains. `<details>` so it
 * needs no client component and stays out of the way once read.
 */
export function CountingRule({ target }: { target: number }) {
  return (
    <details className="group rounded-lg border border-border px-4 py-3">
      <summary className="flex min-h-11 cursor-pointer list-none items-center gap-2 text-sm font-medium text-muted-foreground marker:content-none sm:min-h-0">
        <ChevronRight
          className="size-4 shrink-0 transition-transform group-open:rotate-90"
          aria-hidden
        />
        com es compta
      </summary>
      <ul className="mt-3 max-w-[72ch] list-disc space-y-2 pl-5 text-sm text-muted-foreground">
        <li>
          cada membre contacta {target} empreses noves al mes, per telèfon o per
          correu. una trucada que ningú no agafa no és prou.
        </li>
        <li>
          una empresa compta quan la treus de «Prospectes» a odoo amb el teu
          compte. és per a qui la mou primer, encara que estigui assignada a
          algú altre, i només una vegada per campanya. si la tornes a
          «Prospectes», deixa de comptar.
        </li>
        <li>
          una empresa nova s&apos;ha de crear a «Prospectes» i moure-la després.
          si es crea directament en una altra etapa, no compta.
        </li>
        <li>
          l&apos;objectiu comença el mes després d&apos;entrar a iaeste i
          s&apos;atura al juliol i a l&apos;agost.
        </li>
        <li>
          «amb nota» vol dir que la mateixa persona hi ha deixat escrita una
          trucada, un correu o una nota. no cal perquè compti, però ajuda molt a
          qui la truqui després.
        </li>
      </ul>
    </details>
  );
}
