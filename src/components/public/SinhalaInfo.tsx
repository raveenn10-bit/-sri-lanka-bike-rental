import Link from "next/link";
// Short Sinhala summary for local searchers (බයික් කුලියට / බයික් රෙන්ට් මහරගම / කොළඹ ස්කූටර් කුලියට).
export function SinhalaInfo() {
  return (
    <section lang="si" className="mx-auto max-w-5xl px-4 py-12 font-sinhala sm:px-6">
      <h2 className="text-2xl font-extrabold text-brand-charcoal">මහරගම, පන්නිපිටිය සහ කොළඹ බයික් සහ ස්කූටර් කුලියට</h2>
      <p className="mt-3 leading-relaxed text-slate-700">
        Sri Lanka Bike Rentals ආයතනයෙන් ස්කූටර් සහ මෝටර් සයිකල් දිනපතා, සතිපතා සහ මාසික කුලියට ලබා ගත හැක. අපගේ කාර්යාලය අරව්වල, පන්නිපිටිය (මහරගම) ප්‍රදේශයේ පිහිටා ඇත.
        සෑම කුලියකටම හෙල්මට් එකක් නොමිලේ ලැබේ. මාසික බයික් කුලියට ගන්නා අයට කිලෝමීටර් 3,000ක් ඇතුළත් වේ.
      </p>
      <ul className="mt-4 grid gap-2 text-sm text-slate-700 sm:grid-cols-2">
        <li className="rounded-xl bg-slate-50 p-3"><b>ලාංකිකයන්ට:</b> ජාතික හැඳුනුම්පත, රියදුරු බලපත්‍රය, ඇපකරුගේ හැඳුනුම්පත, විදුලි/ජල බිල හෝ වැටුප් පත්‍රිකාව (අවම ලේඛන 3ක්). තැන්පතුව රු. 10,000.</li>
        <li className="rounded-xl bg-slate-50 p-3"><b>විදේශිකයන්ට:</b> ගමන් බලපත්‍රය සහ වලංගු රියදුරු බලපත්‍රය පමණි. තැන්පතුව රු. 30,000.</li>
      </ul>
      <p className="mt-4 text-sm text-slate-600">වෙන්කරවා ගැනීමට <Link href="/booking" className="font-bold text-brand-red">මෙතැන ක්ලික් කරන්න</Link> හෝ 077 457 8474 අමතන්න.</p>
    </section>
  );
}
