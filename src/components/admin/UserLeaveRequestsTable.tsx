
import React, { useState, useEffect } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from '@/components/ui/form';
import { Input } from '@/components/ui/input';
import { Calendar as CalendarComponent } from '@/components/ui/calendar';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { Eye, Calendar, Edit, CalendarIcon, Download } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { format } from 'date-fns';
import { cn } from '@/lib/utils';
import { toast } from 'sonner';
import { z } from 'zod';
import apiClient from '@/utils/apiClient';

interface LeaveRequest {
  id: string;
  date_demande: string;
  date_debut: string;
  date_fin: string;
  jours_pris: number;
}

interface UserLeaveRequestsTableProps {
  userId: string | undefined;
}

const editLeaveSchema = z.object({
  date_debut: z.date({
    required_error: "La date de début est obligatoire.",
  }),
  jours_pris: z.number({
    required_error: "Le nombre de jours est obligatoire.",
  }).min(1, "Le nombre de jours doit être au moins 1"),
});

type EditLeaveFormData = z.infer<typeof editLeaveSchema>;

const UserLeaveRequestsTable = ({ userId }: UserLeaveRequestsTableProps) => {
  const navigate = useNavigate();
  const [leaveRequests, setLeaveRequests] = useState<LeaveRequest[]>([]);
  const [loading, setLoading] = useState(true);
  const [editDialogOpen, setEditDialogOpen] = useState(false);
  const [editingRequest, setEditingRequest] = useState<LeaveRequest | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  
  const form = useForm<EditLeaveFormData>({
    resolver: zodResolver(editLeaveSchema),
  });

  useEffect(() => {
    if (userId) {
      fetchLeaveRequests();
    }
  }, [userId]);

  const fetchLeaveRequests = async () => {
    try {
      setLoading(true);
      const response = await apiClient.get(`/admin/user/${userId}/conges`);
      setLeaveRequests(response.data || []);
    } catch (error) {
      console.error('Erreur lors du chargement des demandes de congés:', error);
      setLeaveRequests([]);
    } finally {
      setLoading(false);
    }
  };

  const handleViewDetails = (requestId: string) => {
    navigate(`/leave-details/${requestId}`);
  };

  const handleEditRequest = (request: LeaveRequest) => {
    setEditingRequest(request);
    form.reset({
      date_debut: new Date(request.date_debut),
      jours_pris: request.jours_pris,
    });
    setEditDialogOpen(true);
  };

  const handleEditSubmit = async (data: EditLeaveFormData) => {
    if (!editingRequest) return;
    
    try {
      setIsSubmitting(true);
      await apiClient.post('/modif-congé', {
        id: editingRequest.id,
        date_debut: data.date_debut.toISOString(),
        jours_pris: data.jours_pris,
      });
      
      toast.success('Demande de congé modifiée avec succès');
      setEditDialogOpen(false);
      setEditingRequest(null);
      form.reset();
      
      // Refresh the data
      fetchLeaveRequests();
    } catch (error) {
      console.error('Erreur lors de la modification:', error);
      toast.error('Erreur lors de la modification de la demande');
    } finally {
      setIsSubmitting(false);
    }
  };

  const formatDate = (dateString: string) => {
    if (!dateString) return 'N/A';
    try {
      return new Date(dateString).toLocaleDateString('fr-FR');
    } catch {
      return dateString;
    }
  };

  const handleExportLeaveRequests = () => {
    const headers = ['Date demande', 'Date de début', 'Date de fin', 'Jours pris'];
    const data = leaveRequests.map(request => [
      formatDate(request.date_demande),
      formatDate(request.date_debut),
      formatDate(request.date_fin),
      request.jours_pris || 0
    ]);
    
    const csvContent = [
      headers.join(','),
      ...data.map(row => row.map(cell => 
        typeof cell === 'string' && (cell.includes(',') || cell.includes('"')) ? `"${cell.replace(/"/g, '""')}"` : cell
      ).join(','))
    ].join('\n');
    
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.setAttribute('href', url);
    link.setAttribute('download', `conges_historique_${userId}.csv`);
    link.style.visibility = 'hidden';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  return (
    <Card>
      <CardHeader>
        <div className="flex items-center justify-between">
          <CardTitle className="flex items-center gap-2">
            <Calendar className="h-5 w-5" />
            Historique des Demandes de Congés
          </CardTitle>
          <Button
            onClick={handleExportLeaveRequests}
            variant="outline"
            size="sm"
            disabled={leaveRequests.length === 0}
            className="gap-2"
          >
            <Download className="h-4 w-4" />
            Exporter en CSV
          </Button>
        </div>
      </CardHeader>
      <CardContent>
        <div className="overflow-x-auto">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Date demande</TableHead>
                <TableHead>Date de début</TableHead>
                <TableHead>Date de fin</TableHead>
                <TableHead className="text-center">Jours pris</TableHead>
                <TableHead className="text-center">Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {loading ? (
                <TableRow>
                  <TableCell colSpan={5} className="text-center py-8">
                    Chargement...
                  </TableCell>
                </TableRow>
              ) : leaveRequests.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={5} className="text-center py-8 text-gray-500">
                    Aucune demande de congé trouvée
                  </TableCell>
                </TableRow>
              ) : (
                leaveRequests.map((request) => (
                  <TableRow key={request.id} className="hover:bg-gray-50">
                    <TableCell>{formatDate(request.date_demande)}</TableCell>
                    <TableCell>{formatDate(request.date_debut)}</TableCell>
                    <TableCell>{formatDate(request.date_fin)}</TableCell>
                    <TableCell className="text-center">
                      <span className="inline-flex items-center px-2 py-1 rounded-full text-sm bg-blue-100 text-blue-800">
                        {request.jours_pris || 0} jours
                      </span>
                    </TableCell>
                    <TableCell className="text-center">
                      <div className="flex items-center justify-center gap-1">
                        <Button 
                          variant="ghost" 
                          size="icon"
                          title="Voir les détails"
                          onClick={() => handleViewDetails(request.id)}
                        >
                          <Eye className="h-4 w-4" />
                        </Button>
                        <Button 
                          variant="ghost" 
                          size="icon"
                          title="Modifier"
                          onClick={() => handleEditRequest(request)}
                        >
                          <Edit className="h-4 w-4" />
                        </Button>
                      </div>
                    </TableCell>
                  </TableRow>
                ))
              )}
            </TableBody>
          </Table>
        </div>
      </CardContent>

      {/* Edit Dialog */}
      <Dialog open={editDialogOpen} onOpenChange={setEditDialogOpen}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Modifier la demande de congé</DialogTitle>
          </DialogHeader>
          <Form {...form}>
            <form onSubmit={form.handleSubmit(handleEditSubmit)} className="space-y-4">
              <FormField
                control={form.control}
                name="date_debut"
                render={({ field }) => (
                  <FormItem className="flex flex-col">
                    <FormLabel>Date de début <span className="text-red-500">*</span></FormLabel>
                    <Popover>
                      <PopoverTrigger asChild>
                        <FormControl>
                          <Button
                            variant="outline"
                            className={cn(
                              "w-full pl-3 text-left font-normal",
                              !field.value && "text-muted-foreground"
                            )}
                          >
                            {field.value ? (
                              format(field.value, "dd/MM/yyyy")
                            ) : (
                              <span>Sélectionner une date</span>
                            )}
                            <CalendarIcon className="ml-auto h-4 w-4 opacity-50" />
                          </Button>
                        </FormControl>
                      </PopoverTrigger>
                      <PopoverContent className="w-auto p-0" align="start">
                        <CalendarComponent
                          mode="single"
                          selected={field.value}
                          onSelect={field.onChange}
                          initialFocus
                          className={cn("p-3 pointer-events-auto")}
                        />
                      </PopoverContent>
                    </Popover>
                    <FormMessage />
                  </FormItem>
                )}
              />
              <FormField
                control={form.control}
                name="jours_pris"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Nombre de jours <span className="text-red-500">*</span></FormLabel>
                    <FormControl>
                      <Input
                        type="number"
                        min="1"
                        {...field}
                        onChange={(e) => field.onChange(parseInt(e.target.value) || 0)}
                        placeholder="Entrez le nombre de jours"
                      />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
              <div className="flex justify-end gap-2 pt-4">
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => setEditDialogOpen(false)}
                  disabled={isSubmitting}
                >
                  Annuler
                </Button>
                <Button type="submit" disabled={isSubmitting}>
                  {isSubmitting ? 'Modification...' : 'Modifier'}
                </Button>
              </div>
            </form>
          </Form>
        </DialogContent>
      </Dialog>
    </Card>
  );
};

export default UserLeaveRequestsTable;
