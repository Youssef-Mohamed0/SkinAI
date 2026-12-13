import { FlaskConical, Sparkles, ShieldAlert } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';

interface IngredientsGuidePageProps {
  onStartScan: () => void;
}

const INGREDIENTS_DATA = [
  {
    name: 'Adapalene 0.1% (Differin / Marpalene)',
    category: 'ريتينويد ليلي • PM',
    pregnancyWarning: true,
    target: 'الحبوب تحت الجلد، الرؤوس السوداء، وتجديد الخلايا (مشتق فيتامين A)',
    how: 'ريتينويد طبي ينظم تقرن الخلايا ويمنع انسداد المسام. يُستخدم ليلاً فقط بكمية بحجم حبة البازلاء مع مرطب داعم للحاجز الجلدي.',
  },
  {
    name: 'Azelaic Acid 15-20% (Skinoren / Azaderm)',
    category: 'آمن للحمل • مضاد للتصبغ',
    pregnancyWarning: false,
    target: 'البشرة الحساسة أو الجافة، الحبوب الملتهبة، والآثار البنية والحمراء',
    how: 'مضاد التهاب ومفتح آمن جداً أثناء الحمل والرضاعة وللبشرة الحساسة، يعالج الحبوب ويخفف فرط التصبغ في نفس الوقت.',
  },
  {
    name: 'Benzoyl Peroxide + Adapalene (Epiduo / Acnex)',
    category: 'علاج موضعي • ريتينويد',
    pregnancyWarning: true,
    target: 'الحبوب الحمراء الملتهبة والرؤوس البيضاء الصديدية',
    how: 'يضخ الأكسجين داخل المسام لتقليل البكتيريا المسببة لحب الشباب وتجفيف البثور سريعاً. يُوضع كنقطة موضعية ليلاً فقط.',
  },
  {
    name: 'Salicylic Acid BHA 2% (Effaclar / CeraVe SA)',
    category: 'مقشر BHA • للدهون',
    pregnancyWarning: false,
    target: 'الرؤوس السوداء، المسام الواسعة، والبشرة الدهنية',
    how: 'حمض محب للدهون يخترق المسام المسدودة ويذيب الزهم المتراكم. يُستخدم من 2 إلى 3 مرات أسبوعياً دون إفراط.',
  },
  {
    name: 'Clindamycin 1% (Clindasol / Dalacin-T)',
    category: 'مضاد حيوي موضعي',
    pregnancyWarning: false,
    target: 'مضاد حيوي موضعي للحبوب الصديدية الملتهبة',
    how: 'يُوضع موضعياً على رأس البثور الملتهبة صباحاً ومساءً لمدة 5 إلى 7 أيام لتهدئة النشاط البكتيري.',
  },
  {
    name: 'Panthenol 5% + Madecassoside (Cicaplast B5 / Shan)',
    category: 'مرمم للحاجز • آمن للجميع',
    pregnancyWarning: false,
    target: 'ترميم حاجز البشرة، الإكزيما، وتهدئة الاحمرار بعد المقشرات',
    how: 'يرمم الحاجز الجلدي ويقلل الجفاف والتهيّج المصاحب لعلاجات حب الشباب النشطة.',
  },
];

export default function IngredientsGuidePage({ onStartScan }: IngredientsGuidePageProps) {
  return (
    <div className="mx-auto max-w-6xl px-4 py-6 sm:px-6 md:py-8 space-y-6 font-arabic" dir="rtl">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div className="space-y-1.5">
          <Badge variant="violet">
            <FlaskConical className="h-3.5 w-3.5" /> مرجع المواد الفعالة الصيدلانية
          </Badge>
          <h1 className="text-2xl md:text-3xl font-extrabold tracking-tight text-foreground">
            دليل المواد الفعالة والأدوية الصيدلانية
          </h1>
          <p className="text-xs text-muted-foreground max-w-2xl leading-relaxed">
            مرجع طبي مبسّط لأشهر المواد الفعالة وأسمائها التجارية في الصيدليات وكيفية استخدامها بأمان حسب نوع البشرة.
          </p>
        </div>

        <Button onClick={onStartScan} className="min-h-[44px] self-start sm:self-auto">
          <Sparkles className="h-4 w-4" />
          <span>فحص صورة جديدة</span>
        </Button>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {INGREDIENTS_DATA.map((item) => (
          <Card key={item.name} className="p-5 sm:p-6 space-y-3 flex flex-col justify-between">
            <div className="space-y-2.5">
              <div className="flex flex-col gap-2 sm:flex-row sm:items-start sm:justify-between">
                <h2 className="text-sm sm:text-base font-extrabold text-foreground font-sans leading-snug" dir="ltr">
                  {item.name}
                </h2>
                {item.pregnancyWarning ? (
                  <Badge variant="amber" className="shrink-0 self-start whitespace-nowrap">
                    <ShieldAlert className="h-3 w-3" /> يُمنع أثناء الحمل
                  </Badge>
                ) : (
                  <Badge variant="emerald" className="shrink-0 self-start whitespace-nowrap">
                    {item.category}
                  </Badge>
                )}
              </div>

              <p className="text-xs font-bold text-[#6D28D9] dark:text-[#A78BFA]">
                الاستخدام الأساسي: {item.target}
              </p>
              <p className="text-xs text-muted-foreground leading-relaxed">{item.how}</p>
            </div>
          </Card>
        ))}
      </div>
    </div>
  );
}
