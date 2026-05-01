import { useQuery } from '@tanstack/react-query';
import { statsApi } from '../services/api';
import { BookOpen, Tag, FileText, TrendingUp } from 'lucide-react';

export function HomeView() {
  const { data, isLoading } = useQuery({
    queryKey: ['stats'],
    queryFn: () => statsApi.get().then(r => r.data!),
  });

  return (
    <div className="h-full flex items-center justify-center bg-surface">
      <div className="text-center max-w-lg px-8">
        <BookOpen size={48} className="mx-auto text-gray-300 mb-6" />
        <h2 className="text-xl font-bold text-gray-700 mb-2">ACM 算法知识库</h2>
        <p className="text-gray-500 mb-8 text-sm leading-relaxed">
          在左侧选择或创建一个知识点开始编辑。
          <br />
          支持从 OIwiki 等算法网站直接导入内容，自动提取标题结构和代码块。
        </p>

        {!isLoading && data && (
          <div className="grid grid-cols-2 gap-4">
            <StatCard icon={<FileText size={20} />} label="知识点" value={data.totalKnowledgePoints} />
            <StatCard icon={<Tag size={20} />} label="标签" value={data.totalTags} />
            <StatCard icon={<TrendingUp size={20} />} label="分类" value={data.totalCategories} />
            <StatCard icon={<BookOpen size={20} />} label="总字数" value={data.totalWords.toLocaleString()} />
          </div>
        )}
      </div>
    </div>
  );
}

function StatCard({ icon, label, value }: { icon: React.ReactNode; label: string; value: string | number }) {
  return (
    <div className="bg-white border border-border rounded-lg p-4 text-left">
      <div className="text-primary mb-1">{icon}</div>
      <div className="text-lg font-bold text-gray-800">{value}</div>
      <div className="text-xs text-gray-400">{label}</div>
    </div>
  );
}
