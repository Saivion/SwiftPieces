/** The Send screen in the agent demo. All measurements follow the device width. */
export function AmountPhone() {
  return (
    <div aria-hidden className="relative aspect-[9/19.2] w-full rounded-[15.5%/7.3%] bg-foreground text-foreground [container-type:inline-size]">
      <div className="absolute inset-[1.6cqw] flex flex-col items-center rounded-[14.6%/6.9%] bg-background px-[6cqw] leading-none">
        <StatusBar />
        <div className="relative flex h-[13cqw] w-full items-center justify-center text-[5cqw] font-semibold">
          <svg viewBox="0 0 20 20" className="absolute left-0 size-[7cqw]" fill="none">
            <path d="m13 3-7 7 7 7" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
          Send
        </div>

        <div className="mt-[5cqw] flex items-center gap-[2.5cqw] text-[4.6cqw] font-medium">
          <span className="grid size-[11cqw] place-items-center rounded-full bg-foreground/10 text-[3.8cqw] font-semibold">MC</span>
          Maya Chen
        </div>
        <p className="relative mt-[9cqw] text-[22cqw] font-semibold tracking-[-0.065em]">
          $500
          <span className="absolute top-[10%] -right-[2.5cqw] h-[85%] w-[0.8cqw] rounded-full bg-[#ff0000]" />
        </p>
        <span className="mt-[3cqw] rounded-full bg-fill px-[3.5cqw] py-[2cqw] text-[4cqw] text-muted">Up to $2,500</span>
        <div className="mt-[10cqw] grid w-full grid-cols-3 gap-[2.5cqw]">
          {["$20", "$50", "$100"].map((amount) => (
            <span key={amount} className="rounded-full border border-[var(--line-strong)] py-[3cqw] text-center text-[4.6cqw] font-medium">{amount}</span>
          ))}
        </div>

        <div className="my-[5cqw] grid w-full flex-1 grid-cols-3 grid-rows-4 place-items-center text-[7.6cqw] font-medium tabular-nums">
          {["1", "2", "3", "4", "5", "6", "7", "8", "9", ".", "0"].map((key) => <span key={key}>{key}</span>)}
          <svg viewBox="0 0 24 24" className="size-[8cqw]" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round">
            <path d="M9 4h11a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2H9L2 12Z M11 9l6 6m0-6-6 6" />
          </svg>
        </div>
        <div className="w-full rounded-full bg-foreground py-[5cqw] text-center text-[5cqw] font-semibold text-background">Send $500</div>
        <span className="mt-[7cqw] mb-[2cqw] h-[1.2cqw] w-[34cqw] rounded-full bg-foreground" />
      </div>
    </div>
  );
}

function StatusBar() {
  return (
    <div className="relative flex h-[14cqw] w-full items-center justify-between px-[4cqw] text-[3.8cqw] font-bold">
      9:41
      <span className="absolute left-1/2 h-[7.8cqw] w-[26.5cqw] -translate-x-1/2 rounded-full bg-black ring-1 ring-white/10" />
      <svg viewBox="0 0 52 12" className="w-[16cqw]" fill="currentColor">
        <path d="M0 8h2v3H0zm4-2h2v5H4zm4-2h2v7H8zm4-3h2v10h-2z" />
        <path d="M18 4a10 10 0 0 1 14 0l-1.6 1.6a7.8 7.8 0 0 0-10.8 0zm2.8 2.8a6 6 0 0 1 8.4 0l-1.6 1.6a3.8 3.8 0 0 0-5.2 0zM23.5 9.5a2 2 0 0 1 3 0L25 11Z" />
        <rect x="35" y="1.5" width="15" height="9" rx="2.5" fill="none" stroke="currentColor" opacity=".5" />
        <rect x="36.5" y="3" width="12" height="6" rx="1.2" />
        <path d="M51 4.5a1.6 1.6 0 0 1 0 3Z" opacity=".5" />
      </svg>
    </div>
  );
}
