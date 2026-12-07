import Link from "next/link";

export default function Footer() {
  return (
    <footer className="bg-[#00385a] text-white shrink-0 mt-auto border-t-4 border-[#009de0]">
      {/* ── Main Footer Body ── */}
      <div className="container mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-10">
        <div className="grid grid-cols-1 md:grid-cols-12 gap-8 lg:gap-12">

          {/* Brand & Mission Statement (Col 1-6) */}
          <div className="md:col-span-6 space-y-3">
            <Link href="/" className="inline-flex items-center gap-3 border-l-2 border-[#009de0] pl-3 group">
              <img
                src="/images/logo-mark.png"
                alt="VMTS Logo Mark"
                className="h-9 w-9 object-contain shrink-0 transition-transform group-hover:scale-105"
              />
              <div>
                <div className="flex items-center gap-2">
                  <span className="font-black tracking-widest uppercase text-base text-white leading-none group-hover:text-[#009de0] transition-colors">
                    VMTS <span className="text-[#009de0]">LEARNING CENTER</span>
                  </span>
                </div>
                <p className="text-[10px] text-zinc-300 uppercase tracking-widest font-bold mt-1">
                  Internal Knowledge & Training Hub
                </p>
              </div>
            </Link>

            <p className="text-xs text-zinc-300 leading-relaxed max-w-md font-medium">
              Empowering Van Marcke team members through interactive training, safety compliance, and continuous professional development.
            </p>
          </div>

          {/* Spacer Column (Col 7) */}
          <div className="hidden lg:block lg:col-span-1" />

          {/* Learning Portal Links (Col 8-9) */}
          <div className="md:col-span-3 lg:col-span-2 space-y-3">
            <h3 className="text-[10px] font-black uppercase tracking-widest text-[#009de0]">
              Learning Center
            </h3>
            <ul className="space-y-2 text-xs font-semibold text-zinc-300">
              <li>
                <Link href="/courses" className="hover:text-white transition-colors">
                  Course Catalog
                </Link>
              </li>
              <li>
                <Link href="/dashboard" className="hover:text-white transition-colors">
                  My Training Progress
                </Link>
              </li>
            </ul>
          </div>

          {/* Company Resources & Intranet (Col 10-12) */}
          <div className="md:col-span-3 lg:col-span-3 space-y-3">
            <h3 className="text-[10px] font-black uppercase tracking-widest text-[#009de0]">
              Company Resources
            </h3>
            <ul className="space-y-2 text-xs font-semibold text-zinc-300">
              <li>
                <a
                  href="https://vanmarckegroup.sharepoint.com/sites/TheREEF"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 hover:text-white transition-colors group"
                >
                  <span>The REEF</span>
                  <svg xmlns="http://www.w3.org/2000/svg" width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" className="text-zinc-400 group-hover:text-white transition-colors">
                    <path d="M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6" />
                    <polyline points="15 3 21 3 21 9" />
                    <line x1="10" y1="14" x2="21" y2="3" />
                  </svg>
                </a>
              </li>
              <li>
                <a
                  href="https://vanmarckegroup.sharepoint.com/sites/TheREEF/SitePages/Human-Resources.aspx?csf=1&web=1&e=g0wq8j"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 hover:text-white transition-colors group"
                >
                  <span>HR Portal</span>
                  <svg xmlns="http://www.w3.org/2000/svg" width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" className="text-zinc-400 group-hover:text-white transition-colors">
                    <path d="M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6" />
                    <polyline points="15 3 21 3 21 9" />
                    <line x1="10" y1="14" x2="21" y2="3" />
                  </svg>
                </a>
              </li>
              <li>
                <a
                  href="https://vanmarckegroup.sharepoint.com/:b:/r/sites/IntranetTest/SiteAssets/Employee%20Handbook%202023.pdf?csf=1&web=1&e=gszn6W"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 hover:text-white transition-colors group"
                >
                  <span>Employee Handbook</span>
                  <svg xmlns="http://www.w3.org/2000/svg" width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" className="text-zinc-400 group-hover:text-white transition-colors">
                    <path d="M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6" />
                    <polyline points="15 3 21 3 21 9" />
                    <line x1="10" y1="14" x2="21" y2="3" />
                  </svg>
                </a>
              </li>
              <li>
                <a
                  href="http://10.200.100.77:3000/it-helpdesk.html"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 hover:text-white transition-colors group"
                >
                  <span>IT Dashboard</span>
                  <svg xmlns="http://www.w3.org/2000/svg" width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" className="text-zinc-400 group-hover:text-white transition-colors">
                    <path d="M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6" />
                    <polyline points="15 3 21 3 21 9" />
                    <line x1="10" y1="14" x2="21" y2="3" />
                  </svg>
                </a>
              </li>
            </ul>
          </div>

        </div>
      </div>

      {/* ── Bottom Bar / Copyright ── */}
      <div className="border-t border-white/10 bg-[#002842] py-4">
        <div className="container mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 flex flex-col sm:flex-row items-center justify-between gap-2 text-center sm:text-left">
          <p className="text-[10px] text-zinc-400 font-bold uppercase tracking-widest">
            © {new Date().getFullYear()} Van Marcke Trade Supply. All rights reserved.
          </p>
          <p className="text-[10px] text-zinc-400 font-medium">
            Internal Use Only — Van Marcke Learning Center
          </p>
        </div>
      </div>
    </footer>
  );
}
