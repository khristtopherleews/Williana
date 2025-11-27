import { useState, useEffect } from 'react';
import { 
  createPartner, 
  updatePartner, 
  deletePartner, 
  subscribePartners,
  getReferralsByStatus,
  updateReferralStatus
} from '../firebase/partners';
import { Users, Plus, Edit2, Trash2, Check, X, DollarSign, TrendingUp, Award, Search } from 'lucide-react';

export default function Indicacoes() {
  const [activeTab, setActiveTab] = useState('parceiros'); // parceiros | comissoes
  const [partners, setPartners] = useState([]);
  const [referrals, setReferrals] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showModal, setShowModal] = useState(false);
  const [modalMode, setModalMode] = useState('create'); // create | edit
  const [selectedPartner, setSelectedPartner] = useState(null);
  const [searchTerm, setSearchTerm] = useState('');
  
  // Form state
  const [formData, setFormData] = useState({
    name: '',
    phone: '',
    email: '',
    establishment: '',
    role: '',
    commissionRate: 10,
    pixKey: '',
    pixType: 'phone',
    notes: ''
  });

  // Subscribe to partners
  useEffect(() => {
    const unsubscribe = subscribePartners((data) => {
      setPartners(data);
      setLoading(false);
    });
    return () => unsubscribe();
  }, []);

  // Load referrals when changing to comissoes tab
  useEffect(() => {
    if (activeTab === 'comissoes') {
      loadReferrals();
    }
  }, [activeTab]);

  const loadReferrals = async () => {
    try {
      setLoading(true);
      const completed = await getReferralsByStatus('completed');
      setReferrals(completed);
    } catch (error) {
      console.error('Erro ao carregar indicações:', error);
      // Se for erro de índice, mostrar mensagem amigável
      if (error.code === 'failed-precondition' || error.message?.includes('requires an index')) {
        alert('Os índices do banco de dados estão sendo criados. Por favor, aguarde alguns minutos e recarregue a página.');
      }
    } finally {
      setLoading(false);
    }
  };

  const handleCreatePartner = () => {
    setModalMode('create');
    setFormData({
      name: '',
      phone: '',
      email: '',
      establishment: '',
      role: '',
      commissionRate: 10,
      pixKey: '',
      pixType: 'phone',
      notes: ''
    });
    setShowModal(true);
  };

  const handleEditPartner = (partner) => {
    setModalMode('edit');
    setSelectedPartner(partner);
    setFormData({
      name: partner.name,
      phone: partner.phone,
      email: partner.email || '',
      establishment: partner.establishment,
      role: partner.role || '',
      commissionRate: partner.commissionRate,
      pixKey: partner.pixKey || '',
      pixType: partner.pixType || 'phone',
      notes: partner.notes || ''
    });
    setShowModal(true);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    try {
      if (modalMode === 'create') {
        await createPartner(formData);
        alert('Parceiro cadastrado com sucesso!');
      } else {
        await updatePartner(selectedPartner.id, formData);
        alert('Parceiro atualizado com sucesso!');
      }
      setShowModal(false);
    } catch (error) {
      console.error('Erro ao salvar parceiro:', error);
      alert('Erro ao salvar parceiro: ' + error.message);
    }
  };

  const handleDeletePartner = async (partnerId) => {
    if (!confirm('Tem certeza que deseja excluir este parceiro?')) return;
    try {
      await deletePartner(partnerId);
      alert('Parceiro excluído com sucesso!');
    } catch (error) {
      console.error('Erro ao excluir parceiro:', error);
      alert('Erro ao excluir parceiro');
    }
  };

  const handleToggleActive = async (partner) => {
    try {
      await updatePartner(partner.id, { isActive: !partner.isActive });
    } catch (error) {
      console.error('Erro ao atualizar status:', error);
    }
  };

  const handlePayCommission = async (referral) => {
    if (!confirm(`Confirmar pagamento de R$ ${referral.commissionValue.toFixed(2)} para ${referral.partnerName}?`)) return;
    try {
      await updateReferralStatus(referral.id, 'paid', 'admin');
      alert('Comissão marcada como paga!');
      loadReferrals();
    } catch (error) {
      console.error('Erro ao pagar comissão:', error);
      alert('Erro ao processar pagamento');
    }
  };

  const filteredPartners = partners.filter(p => 
    p.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
    p.establishment.toLowerCase().includes(searchTerm.toLowerCase()) ||
    p.code.toLowerCase().includes(searchTerm.toLowerCase())
  );

  const totalStats = partners.reduce((acc, p) => ({
    totalPartners: acc.totalPartners + 1,
    activePartners: acc.activePartners + (p.isActive ? 1 : 0),
    totalReferrals: acc.totalReferrals + (p.totalReferrals || 0),
    totalCommission: acc.totalCommission + (p.totalCommission || 0),
    pendingCommission: acc.pendingCommission + (p.pendingCommission || 0)
  }), { totalPartners: 0, activePartners: 0, totalReferrals: 0, totalCommission: 0, pendingCommission: 0 });

  return (
    <div className="min-h-screen bg-gray-50 py-8 px-4 sm:px-6 lg:px-8">
      <div className="max-w-7xl mx-auto">
        {/* Header */}
        <div className="mb-8">
          <h1 className="text-3xl font-bold text-gray-900 flex items-center gap-3">
            <Award className="w-8 h-8 text-primary" />
            Sistema de Indicações
          </h1>
          <p className="mt-2 text-gray-600">
            Gerencie parceiros e comissões de indicação
          </p>
        </div>

        {/* Stats Cards */}
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4 mb-6">
          <div className="bg-white p-6 rounded-lg shadow">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-gray-600">Parceiros Ativos</p>
                <p className="text-2xl font-bold text-gray-900">{totalStats.activePartners}</p>
              </div>
              <Users className="w-8 h-8 text-primary opacity-50" />
            </div>
          </div>

          <div className="bg-white p-6 rounded-lg shadow">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-gray-600">Total Indicações</p>
                <p className="text-2xl font-bold text-gray-900">{totalStats.totalReferrals}</p>
              </div>
              <TrendingUp className="w-8 h-8 text-secondary opacity-50" />
            </div>
          </div>

          <div className="bg-white p-6 rounded-lg shadow">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-gray-600">A Pagar</p>
                <p className="text-2xl font-bold text-orange-600">R$ {totalStats.pendingCommission.toFixed(2)}</p>
              </div>
              <DollarSign className="w-8 h-8 text-orange-500 opacity-50" />
            </div>
          </div>

          <div className="bg-white p-6 rounded-lg shadow">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-gray-600">Total Comissões</p>
                <p className="text-2xl font-bold text-green-600">R$ {totalStats.totalCommission.toFixed(2)}</p>
              </div>
              <Award className="w-8 h-8 text-green-500 opacity-50" />
            </div>
          </div>
        </div>

        {/* Tabs */}
        <div className="bg-white rounded-lg shadow mb-6">
          <div className="border-b border-gray-200">
            <nav className="flex -mb-px">
              <button
                onClick={() => setActiveTab('parceiros')}
                className={`px-6 py-4 text-sm font-medium border-b-2 ${
                  activeTab === 'parceiros'
                    ? 'border-primary text-primary'
                    : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'
                }`}
              >
                Parceiros
              </button>
              <button
                onClick={() => setActiveTab('comissoes')}
                className={`px-6 py-4 text-sm font-medium border-b-2 ${
                  activeTab === 'comissoes'
                    ? 'border-primary text-primary'
                    : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'
                }`}
              >
                Comissões a Pagar
              </button>
            </nav>
          </div>

          {/* Tab Content */}
          <div className="p-6">
            {activeTab === 'parceiros' && (
              <div>
                {/* Search and Add Button */}
                <div className="flex flex-col sm:flex-row gap-4 mb-6">
                  <div className="flex-1 relative">
                    <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 w-5 h-5" />
                    <input
                      type="text"
                      placeholder="Buscar por nome, estabelecimento ou código..."
                      value={searchTerm}
                      onChange={(e) => setSearchTerm(e.target.value)}
                      className="w-full pl-10 pr-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary focus:border-transparent"
                    />
                  </div>
                  <button
                    onClick={handleCreatePartner}
                    className="flex items-center gap-2 px-6 py-2 bg-primary text-white rounded-lg hover:bg-primary/90 transition"
                  >
                    <Plus className="w-5 h-5" />
                    Novo Parceiro
                  </button>
                </div>

                {/* Partners List */}
                {loading ? (
                  <p className="text-center py-8 text-gray-500">Carregando...</p>
                ) : filteredPartners.length === 0 ? (
                  <p className="text-center py-8 text-gray-500">
                    {searchTerm ? 'Nenhum parceiro encontrado' : 'Nenhum parceiro cadastrado'}
                  </p>
                ) : (
                  <div className="space-y-4">
                    {filteredPartners.map((partner) => (
                      <div
                        key={partner.id}
                        className={`border rounded-lg p-4 ${
                          partner.isActive ? 'bg-white border-gray-200' : 'bg-gray-50 border-gray-300 opacity-75'
                        }`}
                      >
                        <div className="flex items-start justify-between">
                          <div className="flex-1">
                            <div className="flex items-center gap-3 mb-2">
                              <h3 className="text-lg font-semibold text-gray-900">
                                {partner.name}
                              </h3>
                              <span className="px-3 py-1 bg-primary/10 text-primary text-sm font-mono rounded">
                                {partner.code}
                              </span>
                              {partner.isActive ? (
                                <span className="px-2 py-1 bg-green-100 text-green-700 text-xs rounded">Ativo</span>
                              ) : (
                                <span className="px-2 py-1 bg-gray-200 text-gray-600 text-xs rounded">Inativo</span>
                              )}
                            </div>
                            
                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-sm text-gray-600 mb-3">
                              <p><strong>Estabelecimento:</strong> {partner.establishment}</p>
                              <p><strong>Cargo:</strong> {partner.role || 'Não informado'}</p>
                              <p><strong>Telefone:</strong> {partner.phone}</p>
                              <p><strong>Comissão:</strong> {partner.commissionRate}%</p>
                            </div>

                            <div className="flex items-center gap-6 text-sm">
                              <div>
                                <span className="text-gray-500">Indicações:</span>
                                <span className="ml-2 font-semibold text-gray-900">{partner.totalReferrals || 0}</span>
                              </div>
                              <div>
                                <span className="text-gray-500">Concluídas:</span>
                                <span className="ml-2 font-semibold text-green-600">{partner.completedReferrals || 0}</span>
                              </div>
                              <div>
                                <span className="text-gray-500">A receber:</span>
                                <span className="ml-2 font-semibold text-orange-600">
                                  R$ {(partner.pendingCommission || 0).toFixed(2)}
                                </span>
                              </div>
                              <div>
                                <span className="text-gray-500">Total pago:</span>
                                <span className="ml-2 font-semibold text-gray-900">
                                  R$ {(partner.paidCommission || 0).toFixed(2)}
                                </span>
                              </div>
                            </div>

                            {partner.pixKey && (
                              <div className="mt-2 text-sm text-gray-600">
                                <strong>Pix:</strong> {partner.pixKey} ({partner.pixType})
                              </div>
                            )}
                          </div>

                          <div className="flex items-center gap-2 ml-4">
                            <button
                              onClick={() => handleToggleActive(partner)}
                              className={`p-2 rounded-lg transition ${
                                partner.isActive
                                  ? 'text-red-600 hover:bg-red-50'
                                  : 'text-green-600 hover:bg-green-50'
                              }`}
                              title={partner.isActive ? 'Desativar' : 'Ativar'}
                            >
                              {partner.isActive ? <X className="w-5 h-5" /> : <Check className="w-5 h-5" />}
                            </button>
                            <button
                              onClick={() => handleEditPartner(partner)}
                              className="p-2 text-blue-600 hover:bg-blue-50 rounded-lg transition"
                              title="Editar"
                            >
                              <Edit2 className="w-5 h-5" />
                            </button>
                            <button
                              onClick={() => handleDeletePartner(partner.id)}
                              className="p-2 text-red-600 hover:bg-red-50 rounded-lg transition"
                              title="Excluir"
                            >
                              <Trash2 className="w-5 h-5" />
                            </button>
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}

            {activeTab === 'comissoes' && (
              <div>
                <h2 className="text-xl font-semibold mb-4">Comissões Concluídas (Aguardando Pagamento)</h2>
                {loading ? (
                  <p className="text-center py-8 text-gray-500">Carregando...</p>
                ) : referrals.length === 0 ? (
                  <p className="text-center py-8 text-gray-500">Nenhuma comissão pendente</p>
                ) : (
                  <div className="space-y-4">
                    {referrals.map((referral) => (
                      <div key={referral.id} className="border border-gray-200 rounded-lg p-4 bg-white">
                        <div className="flex items-start justify-between">
                          <div className="flex-1">
                            <h3 className="text-lg font-semibold text-gray-900 mb-2">
                              {referral.partnerName} ({referral.partnerCode})
                            </h3>
                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-sm text-gray-600">
                              <p><strong>Hóspede:</strong> {referral.guestName || 'Não informado'}</p>
                              <p><strong>Kit:</strong> {referral.kitTitle || 'Não informado'}</p>
                              <p><strong>Valor aluguel:</strong> R$ {referral.rentalValue.toFixed(2)}</p>
                              <p><strong>Taxa:</strong> {referral.commissionRate}%</p>
                            </div>
                            <div className="mt-2">
                              <span className="text-lg font-bold text-green-600">
                                Comissão: R$ {referral.commissionValue.toFixed(2)}
                              </span>
                            </div>
                          </div>
                          <button
                            onClick={() => handlePayCommission(referral)}
                            className="ml-4 px-4 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700 transition flex items-center gap-2"
                          >
                            <Check className="w-5 h-5" />
                            Marcar como Pago
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Modal */}
      {showModal && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-lg max-w-2xl w-full max-h-[90vh] overflow-y-auto">
            <div className="p-6">
              <h2 className="text-2xl font-bold mb-6">
                {modalMode === 'create' ? 'Novo Parceiro' : 'Editar Parceiro'}
              </h2>
              
              <form onSubmit={handleSubmit} className="space-y-4">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      Nome Completo *
                    </label>
                    <input
                      type="text"
                      required
                      value={formData.name}
                      onChange={(e) => setFormData({...formData, name: e.target.value})}
                      className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary focus:border-transparent"
                    />
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      Telefone *
                    </label>
                    <input
                      type="tel"
                      required
                      value={formData.phone}
                      onChange={(e) => setFormData({...formData, phone: e.target.value})}
                      placeholder="64999999999"
                      className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary focus:border-transparent"
                    />
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      Email
                    </label>
                    <input
                      type="email"
                      value={formData.email}
                      onChange={(e) => setFormData({...formData, email: e.target.value})}
                      className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary focus:border-transparent"
                    />
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      Estabelecimento *
                    </label>
                    <input
                      type="text"
                      required
                      value={formData.establishment}
                      onChange={(e) => setFormData({...formData, establishment: e.target.value})}
                      placeholder="Hotel Estrela"
                      className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary focus:border-transparent"
                    />
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      Cargo
                    </label>
                    <input
                      type="text"
                      value={formData.role}
                      onChange={(e) => setFormData({...formData, role: e.target.value})}
                      placeholder="Recepcionista"
                      className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary focus:border-transparent"
                    />
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      Taxa de Comissão (%) *
                    </label>
                    <input
                      type="number"
                      required
                      min="0"
                      max="100"
                      step="0.1"
                      value={formData.commissionRate}
                      onChange={(e) => setFormData({...formData, commissionRate: parseFloat(e.target.value)})}
                      className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary focus:border-transparent"
                    />
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      Chave Pix
                    </label>
                    <input
                      type="text"
                      value={formData.pixKey}
                      onChange={(e) => setFormData({...formData, pixKey: e.target.value})}
                      placeholder="CPF, telefone, email ou chave aleatória"
                      className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary focus:border-transparent"
                    />
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      Tipo de Chave Pix
                    </label>
                    <select
                      value={formData.pixType}
                      onChange={(e) => setFormData({...formData, pixType: e.target.value})}
                      className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary focus:border-transparent"
                    >
                      <option value="phone">Telefone</option>
                      <option value="email">Email</option>
                      <option value="cpf">CPF</option>
                      <option value="random">Chave Aleatória</option>
                    </select>
                  </div>
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Observações
                  </label>
                  <textarea
                    value={formData.notes}
                    onChange={(e) => setFormData({...formData, notes: e.target.value})}
                    rows="3"
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary focus:border-transparent"
                    placeholder="Informações adicionais sobre o parceiro..."
                  />
                </div>

                <div className="flex gap-3 pt-4">
                  <button
                    type="submit"
                    className="flex-1 px-4 py-2 bg-primary text-white rounded-lg hover:bg-primary/90 transition"
                  >
                    {modalMode === 'create' ? 'Cadastrar' : 'Salvar'}
                  </button>
                  <button
                    type="button"
                    onClick={() => setShowModal(false)}
                    className="flex-1 px-4 py-2 bg-gray-200 text-gray-700 rounded-lg hover:bg-gray-300 transition"
                  >
                    Cancelar
                  </button>
                </div>
              </form>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
