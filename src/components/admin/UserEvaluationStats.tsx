
import React, { useState, useEffect } from 'react';
import { Card, CardContent } from '@/components/ui/card';
import { Table, TableHeader, TableBody, TableHead, TableRow, TableCell } from '@/components/ui/table';
import { Button } from '@/components/ui/button';
import { CheckCircle, Clock, BarChart3, Star, Download, RotateCcw } from 'lucide-react';
import { useToast } from '@/hooks/use-toast';
import { Skeleton } from '@/components/ui/skeleton';
import { useNavigate } from 'react-router-dom';
import apiClient from '@/utils/apiClient';

interface UserEvaluationStatsProps {
  userId?: string;
}

interface EvaluationStatsData {
  validees: number;
  en_cours: number;
  moyenne: string;
}

interface EvaluationHistoryItem {
  id: number;
  mission: string;
  client: string;
  heures: number;
  point_fort: string;
  axe_amelioration: string;
  date_auto_eval: string;
  date_eval: string;
  date_validation: string;
  evaluateur: string;
  approbateur: string;
  note_auto_eval: number;
  note_eval: number;
}

const UserEvaluationStats: React.FC<UserEvaluationStatsProps> = ({ userId }) => {
  const navigate = useNavigate();
  const { toast } = useToast();
  const [evaluationStats, setEvaluationStats] = useState<EvaluationStatsData | null>(null);
  const [evaluationHistory, setEvaluationHistory] = useState<EvaluationHistoryItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const fetchEvaluationData = async () => {
      if (!userId) return;
      
      setLoading(true);
      setError(null);
      
      try {
        // Fetch evaluation stats
        const statsResponse = await apiClient.get(`/admin/evaluations/stats?user_id=${userId}`);
        console.log('Evaluation stats API response:', statsResponse.data);
        setEvaluationStats(statsResponse.data);

        // Fetch evaluation history
        const historyResponse = await apiClient.get(`/admin/evaluations/synthese?user_id=${userId}`);
        console.log('Evaluation history API response:', historyResponse.data);
        // Extract the evaluations array from the response
        const evaluations = historyResponse.data?.evaluations || [];
        setEvaluationHistory(Array.isArray(evaluations) ? evaluations : []);
      } catch (err) {
        console.error('Error fetching evaluation data:', err);
        setError('Impossible de charger les données d\'évaluations');
      } finally {
        setLoading(false);
      }
    };

    fetchEvaluationData();
  }, [userId]);

  const handleViewEvaluationDetail = (evaluationId: number) => {
    navigate(`/admin/evaluation-view?id=${evaluationId}&userId=${userId}`);
  };

  const handleRevertToDraft = async (evaluationId: number) => {
    try {
      await apiClient.post(`/admin-retour-brouillon/${evaluationId}`);
      toast({
        title: "Évaluation remise en brouillon",
        description: "L'évaluation a été remise au statut brouillon avec succès.",
      });
      // Refresh the data
      const statsResponse = await apiClient.get(`/admin/evaluations/stats?user_id=${userId}`);
      setEvaluationStats(statsResponse.data);
      const historyResponse = await apiClient.get(`/admin/evaluations/synthese?user_id=${userId}`);
      const evaluations = historyResponse.data?.evaluations || [];
      setEvaluationHistory(Array.isArray(evaluations) ? evaluations : []);
    } catch (err) {
      console.error('Error reverting evaluation to draft:', err);
      toast({
        title: "Erreur",
        description: "Impossible de remettre l'évaluation en brouillon.",
        variant: "destructive",
      });
    }
  };

  const handleExportEvaluations = () => {
    const headers = ['Mission', 'Client', 'Heures', 'Note Auto-Eval', 'Note Eval', 'Évaluateur', 'Approbateur', 'Points forts', 'Axes d\'amélioration', 'Date Auto-Eval', 'Date Eval', 'Date Valid.'];
    const data = evaluationHistory.map(evaluation => [
      evaluation.mission || 'N/A',
      evaluation.client || 'N/A',
      evaluation.heures != null ? evaluation.heures : 'N/A',
      evaluation.note_auto_eval != null ? `${evaluation.note_auto_eval}/5` : 'N/A',
      evaluation.note_eval != null ? `${evaluation.note_eval}/5` : 'N/A',
      evaluation.evaluateur || 'N/A',
      evaluation.approbateur || 'N/A',
      evaluation.point_fort || 'N/A',
      evaluation.axe_amelioration || 'N/A',
      evaluation.date_auto_eval || 'N/A',
      evaluation.date_eval || 'N/A',
      evaluation.date_validation || 'N/A'
    ]);
    
    const csvContent = [
      headers.map(h => `'${h}'`).join(';'),
      ...data.map(row => row.map(cell => `'${cell}'`).join(';'))
    ].join('\n');
    
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.setAttribute('href', url);
    link.setAttribute('download', `evaluations_detail_${userId}.csv`);
    link.style.visibility = 'hidden';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  if (loading) {
    return (
      <section>
        <h2 className="text-2xl font-bold mb-6 flex items-center gap-2">
          Historique des Évaluations
        </h2>
        
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-8">
          {[...Array(3)].map((_, index) => (
            <Card key={index} className="hover:shadow-lg transition-all duration-300">
              <CardContent className="p-6">
                <div className="flex items-center justify-between mb-4">
                  <Skeleton className="h-4 w-24" />
                  <Skeleton className="h-10 w-10 rounded-full" />
                </div>
                <Skeleton className="h-8 w-16" />
              </CardContent>
            </Card>
          ))}
        </div>
      </section>
    );
  }

  if (error) {
    return (
      <section>
        <h2 className="text-2xl font-bold mb-6 flex items-center gap-2">
          Historique des Évaluations
        </h2>
        
        <div className="text-center py-12">
          <div className="text-6xl mb-4">❌</div>
          <h3 className="text-lg font-semibold text-gray-600 mb-2">Erreur de chargement</h3>
          <p className="text-gray-500">{error}</p>
        </div>
      </section>
    );
  }

  if (!evaluationStats) {
    return (
      <section>
        <h2 className="text-2xl font-bold mb-6 flex items-center gap-2">
          Historique des Évaluations
        </h2>
        
        <div className="text-center py-12">
          <div className="text-6xl mb-4">📋</div>
          <h3 className="text-lg font-semibold text-gray-600 mb-2">Aucune donnée</h3>
          <p className="text-gray-500">Les statistiques d'évaluations ne sont pas disponibles.</p>
        </div>
      </section>
    );
  }

  const statsCards = [
    {
      title: 'Évaluations Validées',
      value: evaluationStats.validees.toString(),
      icon: <CheckCircle className="h-6 w-6 text-green-600" />,
      color: 'green'
    },
    {
      title: 'Évaluations En cours',
      value: evaluationStats.en_cours.toString(),
      icon: <Clock className="h-6 w-6 text-amber-600" />,
      color: 'amber'
    },
    {
      title: 'Note globale obtenue',
      value: `${evaluationStats.moyenne}/5`,
      icon: <Star className="h-6 w-6 text-blue-600" />,
      color: 'blue'
    }
  ];

  return (
    <section>
      <h2 className="text-2xl font-bold mb-6 flex items-center gap-2">
        Historique des Évaluations
      </h2>
      
      {/* Cartes Statistiques */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-8">
        {statsCards.map((stat, index) => (
          <Card key={index} className="overflow-hidden transition-all duration-300 hover:shadow-md hover:translate-y-[-4px] group">
            <div className="relative">
              <div className={`absolute inset-0 bg-gradient-to-br ${
                stat.color === 'green' ? 'from-green-50 to-green-100' :
                stat.color === 'amber' ? 'from-amber-50 to-amber-100' :
                'from-blue-50 to-blue-100'
              } opacity-50 group-hover:opacity-70 transition-opacity`}></div>
              
              <div className="absolute inset-0 bg-white/80 backdrop-blur-[2px] group-hover:backdrop-blur-[1px] transition-all"></div>
              
              <CardContent className="p-6 relative">
                <div className="flex items-center justify-between mb-4">
                  <h3 className="text-sm font-medium text-gray-500">{stat.title}</h3>
                  <div className={`h-10 w-10 rounded-full flex items-center justify-center border ${
                    stat.color === 'green' ? 'border-green-200 bg-green-500/10' :
                    stat.color === 'amber' ? 'border-amber-200 bg-amber-500/10' :
                    'border-blue-200 bg-blue-500/10'
                  }`}>
                    {stat.icon}
                  </div>
                </div>
                
                <div className="space-y-1">
                  <p className="text-2xl font-bold">{stat.value}</p>
                </div>
              </CardContent>
            </div>
          </Card>
        ))}
      </div>

      {/* Tableau des Évaluations */}
      <Card className="shadow-md">
        <CardContent className="p-0">
          <div className="p-4 border-b flex items-center justify-between">
            <h3 className="text-lg font-semibold">Détail des Évaluations</h3>
            <Button
              onClick={handleExportEvaluations}
              variant="outline"
              size="sm"
              disabled={evaluationHistory.length === 0}
              className="gap-2"
            >
              <Download className="h-4 w-4" />
              Exporter en CSV
            </Button>
          </div>
          <div className="overflow-x-auto">
            <Table>
              <TableHeader className="bg-gray-50">
                <TableRow>
                  <TableHead className="font-semibold text-xs">Mission</TableHead>
                  <TableHead className="font-semibold text-xs">Client</TableHead>
                  <TableHead className="font-semibold text-xs">Heures</TableHead>
                  <TableHead className="font-semibold text-xs">Note Auto-Eval</TableHead>
                  <TableHead className="font-semibold text-xs">Note Eval</TableHead>
                  <TableHead className="font-semibold text-xs">Évaluateur</TableHead>
                  <TableHead className="font-semibold text-xs">Approbateur</TableHead>
                  <TableHead className="font-semibold text-xs">Points forts</TableHead>
                  <TableHead className="font-semibold text-xs">Axes d'amélioration</TableHead>
                  <TableHead className="font-semibold text-xs">Date Auto-Eval</TableHead>
                  <TableHead className="font-semibold text-xs">Date Eval</TableHead>
                  <TableHead className="font-semibold text-xs">Date Valid.</TableHead>
                  <TableHead className="font-semibold text-xs text-center">Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {evaluationHistory.map((evaluation, index) => (
                  <TableRow key={index} className="hover:bg-gray-50 transition-colors">
                    <TableCell className="font-medium text-xs">{evaluation.mission}</TableCell>
                    <TableCell className="text-xs">{evaluation.client}</TableCell>
                    <TableCell className="text-xs">{evaluation.heures}</TableCell>
                    <TableCell className="text-xs">
                      <span className="font-semibold">{evaluation.note_auto_eval}/5</span>
                    </TableCell>
                    <TableCell className="text-xs">
                      <span className="font-semibold">{evaluation.note_eval}/5</span>
                    </TableCell>
                    <TableCell className="text-xs">{evaluation.evaluateur}</TableCell>
                    <TableCell className="text-xs">{evaluation.approbateur}</TableCell>
                    <TableCell className="max-w-xs truncate text-xs" title={evaluation.point_fort}>{evaluation.point_fort}</TableCell>
                    <TableCell className="max-w-xs truncate text-xs" title={evaluation.axe_amelioration}>{evaluation.axe_amelioration}</TableCell>
                    <TableCell className="text-xs">{evaluation.date_auto_eval}</TableCell>
                    <TableCell className="text-xs">{evaluation.date_eval}</TableCell>
                    <TableCell className="text-xs">{evaluation.date_validation}</TableCell>
                    <TableCell className="text-center">
                      <div className="flex items-center justify-center gap-1">
                        <Button 
                          variant="ghost" 
                          size="icon" 
                          title="Voir le détail"
                          onClick={() => handleViewEvaluationDetail(evaluation.id)}
                        >
                          <BarChart3 className="h-4 w-4" />
                        </Button>
                        <Button 
                          variant="ghost" 
                          size="icon" 
                          title="Remettre en brouillon"
                          onClick={() => handleRevertToDraft(evaluation.id)}
                        >
                          <RotateCcw className="h-4 w-4" />
                        </Button>
                      </div>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>
          {evaluationHistory.length === 0 && (
            <div className="text-center py-12">
              <div className="text-6xl mb-4">📋</div>
              <h3 className="text-lg font-semibold text-gray-600 mb-2">Aucune évaluation</h3>
              <p className="text-gray-500">Les évaluations de cet employé apparaîtront ici.</p>
            </div>
          )}
        </CardContent>
      </Card>
    </section>
  );
};

export default UserEvaluationStats;
