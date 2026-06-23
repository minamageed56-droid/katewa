import React, { useState, useEffect } from 'react';
import { Helmet } from 'react-helmet';
import { Play, FileText, CheckCircle, Clock, Download, Eye, MonitorPlay, Loader2 } from 'lucide-react';
import { Card, CardContent } from '@/components/ui/card';
import { Badge }  from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { studentAPI, lessonsAPI } from '@/api/services';
import { toast } from 'sonner';

export default function StudentOnlinePage() {
  const [lessons,  setLessons]  = useState([]);
  const [loading,  setLoading]  = useState(true);
  const [progress, setProgress] = useState({ watched:0, total:0, percentage:0 });

  useEffect(() => {
    studentAPI.lessons()
      .then(d => { setLessons(d.lessons||[]); setProgress(d.progress||{ watched:0, total:0, percentage:0 }); })
      .catch(() => {
        // Demo fallback
        setLessons([
          { _id:'v1', title:'مقدمة في المادة — الفصل الأول', duration:'28:45', type:'video', order:1, watched:true,  completed:true },
          { _id:'v2', title:'الوحدة الثانية — تفاصيل', duration:'35:20', type:'video', order:2, watched:false, completed:false },
          { _id:'f1', title:'ملزمة الوحدة الأولى', fileType:'pdf', fileSize:'2.4 MB', type:'file', order:1 },
        ]);
        setProgress({ watched:1, total:2, percentage:50 });
      })
      .finally(() => setLoading(false));
  }, []);

  const markWatched = async (lessonId) => {
    try {
      await lessonsAPI.markWatched(lessonId, { completed: true });
      setLessons(prev => prev.map(l => l._id===lessonId ? {...l, watched:true, completed:true} : l));
      const newWatched = lessons.filter(l=>l.type==='video'&&(l._id===lessonId||l.watched)).length;
      const total = lessons.filter(l=>l.type==='video').length;
      setProgress({ watched:newWatched, total, percentage: total>0 ? Math.round((newWatched/total)*100) : 0 });
      toast.success('تم تسجيل المشاهدة');
    } catch {
      // Demo: just update locally
      setLessons(prev => prev.map(l => l._id===lessonId ? {...l, watched:true, completed:true} : l));
    }
  };

  const videos = lessons.filter(l => l.type==='video');
  const files  = lessons.filter(l => l.type==='file');

  return (
    <>
      <Helmet><title>أون لاين | منصة الطالب</title></Helmet>
      <div className="p-4 sm:p-6 max-w-4xl mx-auto space-y-6">
        <div className="flex items-start gap-4">
          <div className="w-12 h-12 rounded-xl bg-primary/10 flex items-center justify-center shrink-0"><MonitorPlay className="h-6 w-6 text-primary" /></div>
          <div><h2 className="text-2xl font-extrabold mb-0.5">أون لاين</h2><p className="text-muted-foreground text-sm">المحتوى الرقمي الخاص بمرحلتك</p></div>
        </div>

        {loading ? <div className="flex justify-center py-12"><Loader2 className="h-8 w-8 animate-spin text-primary" /></div> : (
          <>
            {/* Progress */}
            <Card className="border-2 border-primary/20 shadow-sm">
              <CardContent className="p-5">
                <div className="flex items-center justify-between mb-3">
                  <p className="font-bold">تقدمك في المحتوى</p>
                  <span className="text-sm font-bold text-primary">{progress.watched} / {progress.total} فيديو</span>
                </div>
                <div className="h-3 bg-muted rounded-full overflow-hidden">
                  <div className="h-full bg-primary rounded-full transition-all duration-500" style={{width:`${progress.percentage}%`}} />
                </div>
                <p className="text-xs text-muted-foreground mt-2">{progress.percentage}% من المحتوى تمت مشاهدته</p>
              </CardContent>
            </Card>

            {/* Videos */}
            {videos.length>0 && (
              <div className="space-y-4">
                <h3 className="text-lg font-bold flex items-center gap-2"><Play className="h-5 w-5 text-primary" />الفيديوهات ({videos.length})</h3>
                <div className="space-y-3">
                  {videos.map(video => (
                    <Card key={video._id} className={`border shadow-sm transition-all ${video.watched?'border-green-400/40 ring-1 ring-green-300/20':''}`}>
                      <CardContent className="p-4 sm:p-5 flex items-start gap-4">
                        <div className={`w-12 h-12 rounded-xl flex items-center justify-center shrink-0 ${video.watched?'bg-green-100':'bg-primary/10'}`}>
                          {video.watched ? <CheckCircle className="h-6 w-6 text-green-600" /> : <Play className="h-6 w-6 text-primary" />}
                        </div>
                        <div className="flex-1 min-w-0">
                          <div className="flex items-center gap-2 flex-wrap mb-0.5">
                            <span className="text-xs text-muted-foreground font-mono">#{video.order}</span>
                            {video.watched && <Badge className="text-xs bg-green-100 text-green-700 border-green-200">شاهدت ✓</Badge>}
                          </div>
                          <p className="font-bold text-sm sm:text-base">{video.title}</p>
                          {video.duration && <p className="text-xs text-muted-foreground mt-1 flex items-center gap-1"><Clock className="h-3 w-3" />{video.duration}</p>}
                          <div className="mt-3">
                            {video.watched ? (
                              <Button variant="outline" size="sm" className="gap-2 h-8 text-xs text-green-700 border-green-300">
                                <Eye className="h-3.5 w-3.5" />مشاهدة مرة أخرى
                              </Button>
                            ) : (
                              <Button size="sm" className="gap-2 h-8 text-xs" onClick={()=>markWatched(video._id)}>
                                <Play className="h-3.5 w-3.5" />شاهد الآن
                              </Button>
                            )}
                          </div>
                        </div>
                      </CardContent>
                    </Card>
                  ))}
                </div>
              </div>
            )}

            {/* Files */}
            {files.length>0 && (
              <div className="space-y-4">
                <h3 className="text-lg font-bold flex items-center gap-2"><FileText className="h-5 w-5 text-primary" />الملفات ({files.length})</h3>
                <div className="grid sm:grid-cols-2 gap-3">
                  {files.map(file=>(
                    <Card key={file._id} className="border shadow-sm hover:shadow-md transition-shadow">
                      <CardContent className="p-4 flex items-center gap-4">
                        <div className="w-11 h-11 rounded-xl bg-red-50 flex items-center justify-center shrink-0">
                          <FileText className="h-5 w-5 text-red-600" />
                        </div>
                        <div className="flex-1 min-w-0">
                          <p className="font-semibold text-sm truncate">{file.title}</p>
                          <div className="flex gap-2 mt-0.5">
                            {file.fileType && <Badge variant="outline" className="text-xs py-0 px-2 h-5 uppercase">{file.fileType}</Badge>}
                            {file.fileSize && <span className="text-xs text-muted-foreground">{file.fileSize}</span>}
                          </div>
                        </div>
                        {file.fileUrl && (
                          <Button variant="ghost" size="sm" className="h-8 w-8 p-0 hover:text-primary" asChild>
                            <a href={file.fileUrl} target="_blank" rel="noreferrer"><Download className="h-4 w-4" /></a>
                          </Button>
                        )}
                      </CardContent>
                    </Card>
                  ))}
                </div>
              </div>
            )}
          </>
        )}
      </div>
    </>
  );
}
