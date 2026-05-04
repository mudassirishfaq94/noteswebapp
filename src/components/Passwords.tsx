import { useState, useEffect, useRef } from 'react'
import { supabase, Password } from '../lib/supabase'
import { Plus, Edit2, Trash2, X, Save, Eye, EyeOff, Copy, Check, KeyRound, Search } from 'lucide-react'

export default function Passwords() {
  const [passwords, setPasswords] = useState<Password[]>([])
  const [filteredPasswords, setFilteredPasswords] = useState<Password[]>([])
  const [loading, setLoading] = useState(true)
  const [isModalOpen, setIsModalOpen] = useState(false)
  const [editingPassword, setEditingPassword] = useState<Password | null>(null)
  const [formData, setFormData] = useState({
    website: '',
    username: '',
    password: '',
    notes: '',
  })
  const [showPassword, setShowPassword] = useState<Record<string, boolean>>({})
  const [copiedId, setCopiedId] = useState<string | null>(null)
  const [searchText, setSearchText] = useState('')
  const [showDropdown, setShowDropdown] = useState(false)
  const [highlightedIndex, setHighlightedIndex] = useState(0)
  const searchRef = useRef<HTMLDivElement>(null)
  const inputRef = useRef<HTMLInputElement>(null)

  useEffect(() => {
    fetchPasswords()
  }, [])

  useEffect(() => {
    if (searchText.trim() === '') {
      setFilteredPasswords(passwords)
      setShowDropdown(false)
    } else {
      const filtered = passwords.filter(
        (pwd) =>
          pwd.website.toLowerCase().includes(searchText.toLowerCase()) ||
          pwd.username.toLowerCase().includes(searchText.toLowerCase()) ||
          pwd.notes.toLowerCase().includes(searchText.toLowerCase())
      )
      setFilteredPasswords(filtered)
      setShowDropdown(true)
      setHighlightedIndex(0)
    }
  }, [searchText, passwords])

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (searchRef.current && !searchRef.current.contains(event.target as Node)) {
        setShowDropdown(false)
      }
    }
    document.addEventListener('mousedown', handleClickOutside)
    return () => document.removeEventListener('mousedown', handleClickOutside)
  }, [])

  const fetchPasswords = async () => {
    try {
      const { data: { user } } = await supabase.auth.getUser()
      if (!user) return

      const { data, error } = await supabase
        .from('passwords')
        .select('*')
        .eq('user_id', user.id)
        .order('created_at', { ascending: false })

      if (error) throw error
      setPasswords(data || [])
      setFilteredPasswords(data || [])
    } catch (error) {
      console.error('Error fetching passwords:', error)
    } finally {
      setLoading(false)
    }
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    try {
      const { data: { user } } = await supabase.auth.getUser()
      if (!user) return

      if (editingPassword) {
        const { error } = await supabase
          .from('passwords')
          .update({
            website: formData.website,
            username: formData.username,
            password: formData.password,
            notes: formData.notes,
            updated_at: new Date().toISOString(),
          })
          .eq('id', editingPassword.id)

        if (error) throw error
      } else {
        const { error } = await supabase.from('passwords').insert([
          {
            user_id: user.id,
            website: formData.website,
            username: formData.username,
            password: formData.password,
            notes: formData.notes,
          },
        ])

        if (error) throw error
      }

      setIsModalOpen(false)
      setEditingPassword(null)
      setFormData({ website: '', username: '', password: '', notes: '' })
      fetchPasswords()
      setSearchText('')
    } catch (error) {
      console.error('Error saving password:', error)
      alert('Error saving password')
    }
  }

  const handleEdit = (password: Password) => {
    setEditingPassword(password)
    setFormData({
      website: password.website,
      username: password.username,
      password: password.password,
      notes: password.notes,
    })
    setIsModalOpen(true)
  }

  const handleDelete = async (id: string) => {
    if (!confirm('Are you sure you want to delete this password?')) return

    try {
      const { error } = await supabase.from('passwords').delete().eq('id', id)
      if (error) throw error
      fetchPasswords()
    } catch (error) {
      console.error('Error deleting password:', error)
      alert('Error deleting password')
    }
  }

  const openNewPassword = () => {
    setEditingPassword(null)
    setFormData({ website: '', username: '', password: '', notes: '' })
    setIsModalOpen(true)
  }

  const toggleShowPassword = (id: string) => {
    setShowPassword((prev) => ({ ...prev, [id]: !prev[id] }))
  }

  const copyToClipboard = async (text: string, id: string) => {
    try {
      await navigator.clipboard.writeText(text)
      setCopiedId(id)
      setTimeout(() => setCopiedId(null), 2000)
    } catch (err) {
      console.error('Failed to copy:', err)
    }
  }

  const generatePassword = () => {
    const chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789!@#$%^&*'
    let password = ''
    for (let i = 0; i < 16; i++) {
      password += chars.charAt(Math.floor(Math.random() * chars.length))
    }
    setFormData({ ...formData, password })
  }

  if (loading) {
    return (
      <div className="flex justify-center items-center h-64">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600"></div>
      </div>
    )
  }

  return (
    <div className="px-4 sm:px-0">
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 mb-6">
        <h1 className="text-2xl font-bold text-gray-900">Password Manager</h1>
        <div className="flex flex-col sm:flex-row gap-3 w-full sm:w-auto">
          <div className="relative" ref={searchRef}>
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-5 w-5 text-gray-400" />
            <input
              ref={inputRef}
              type="text"
              value={searchText}
              onChange={(e) => setSearchText(e.target.value)}
              onFocus={() => searchText.trim() !== '' && setShowDropdown(true)}
              onKeyDown={(e) => {
                if (e.key === 'ArrowDown') {
                  e.preventDefault()
                  setHighlightedIndex((prev) => (prev + 1) % Math.min(filteredPasswords.length, 5))
                } else if (e.key === 'ArrowUp') {
                  e.preventDefault()
                  setHighlightedIndex((prev) => (prev - 1 + Math.min(filteredPasswords.length, 5)) % Math.min(filteredPasswords.length, 5))
                } else if (e.key === 'Enter' && filteredPasswords.length > 0) {
                  e.preventDefault()
                  const selected = filteredPasswords[highlightedIndex]
                  if (selected) {
                    handleEdit(selected)
                    setShowDropdown(false)
                    setSearchText('')
                  }
                } else if (e.key === 'Escape') {
                  setShowDropdown(false)
                }
              }}
              className="pl-10 pr-10 py-2 border border-gray-300 rounded-lg focus:ring-blue-500 focus:border-blue-500 w-full sm:w-80"
              placeholder="Search passwords by website, username..."
            />
            {searchText && (
              <button
                onClick={() => {
                  setSearchText('')
                  inputRef.current?.focus()
                }}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600"
              >
                <X className="h-4 w-4" />
              </button>
            )}
            {showDropdown && filteredPasswords.length > 0 && (
              <div className="absolute z-10 w-full mt-1 bg-white rounded-lg shadow-lg border border-gray-200 max-h-60 overflow-auto">
                {filteredPasswords.slice(0, 5).map((pwd, index) => (
                  <div
                    key={pwd.id}
                    onClick={() => {
                      handleEdit(pwd)
                      setShowDropdown(false)
                      setSearchText('')
                    }}
                    className={`px-4 py-3 cursor-pointer border-b border-gray-100 last:border-0 hover:bg-blue-50 ${
                      index === highlightedIndex ? 'bg-blue-50' : ''
                    }`}
                  >
                    <div className="flex items-center">
                      <div className="h-6 w-6 bg-blue-100 rounded flex items-center justify-center mr-2 flex-shrink-0">
                        <span className="text-sm font-bold text-blue-600">{pwd.website.charAt(0).toUpperCase()}</span>
                      </div>
                      <div>
                        <p className="text-sm font-medium text-gray-900">{pwd.website}</p>
                        <p className="text-xs text-gray-500">{pwd.username}</p>
                      </div>
                    </div>
                  </div>
                ))}
                {filteredPasswords.length > 5 && (
                  <div className="px-4 py-2 text-xs text-gray-500 text-center border-t border-gray-100">
                    +{filteredPasswords.length - 5} more results
                  </div>
                )}
              </div>
            )}
            {showDropdown && searchText && filteredPasswords.length === 0 && (
              <div className="absolute z-10 w-full mt-1 bg-white rounded-lg shadow-lg border border-gray-200 p-4 text-sm text-gray-500 text-center">
                No passwords found
              </div>
            )}
          </div>
          {searchText && (
            <button
              onClick={() => setSearchText('')}
              className="px-4 py-2 text-sm text-gray-600 hover:text-gray-900"
            >
              Clear
            </button>
          )}
          <button
            onClick={openNewPassword}
            className="inline-flex items-center justify-center px-4 py-2 border border-transparent rounded-lg shadow-sm text-sm font-medium text-white bg-blue-600 hover:bg-blue-700"
          >
            <Plus className="h-5 w-5 mr-2" />
            Add Password
          </button>
        </div>
      </div>

      {filteredPasswords.length === 0 ? (
        <div className="text-center py-12 bg-white rounded-lg shadow">
          <KeyRound className="mx-auto h-12 w-12 text-gray-400" />
          <h3 className="mt-2 text-sm font-medium text-gray-900">No passwords saved</h3>
          <p className="mt-1 text-sm text-gray-500">
            {searchText ? 'No passwords match your search.' : 'Start storing your passwords securely.'}
          </p>
          {!searchText && (
            <div className="mt-6">
              <button
                onClick={openNewPassword}
                className="inline-flex items-center px-4 py-2 border border-transparent shadow-sm text-sm font-medium rounded-md text-white bg-blue-600 hover:bg-blue-700"
              >
                <Plus className="h-5 w-5 mr-2" />
                Add Password
              </button>
            </div>
          )}
        </div>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {filteredPasswords.map((item) => (
            <div
              key={item.id}
              className="bg-white rounded-lg shadow hover:shadow-md transition-shadow p-6"
            >
              <div className="flex justify-between items-start mb-4">
                <div className="flex items-center">
                  <div className="h-10 w-10 bg-blue-100 rounded-lg flex items-center justify-center mr-3">
                    <span className="text-lg font-bold text-blue-600">
                      {item.website.charAt(0).toUpperCase()}
                    </span>
                  </div>
                  <div>
                    <h3 className="text-lg font-semibold text-gray-900">{item.website}</h3>
                    <p className="text-sm text-gray-500">{item.username}</p>
                  </div>
                </div>
                <div className="flex space-x-1">
                  <button
                    onClick={() => handleEdit(item)}
                    className="p-1 text-gray-400 hover:text-blue-600 transition-colors"
                  >
                    <Edit2 className="h-4 w-4" />
                  </button>
                  <button
                    onClick={() => handleDelete(item.id)}
                    className="p-1 text-gray-400 hover:text-red-600 transition-colors"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              </div>

              <div className="space-y-3">
                <div className="flex items-center justify-between bg-gray-50 rounded-lg p-3">
                  <div className="flex items-center flex-1 min-w-0">
                    <span className="text-sm text-gray-600 mr-2">Password:</span>
                    <span className="text-sm font-mono text-gray-900 truncate">
                      {showPassword[item.id] ? item.password : '••••••••••••••'}
                    </span>
                  </div>
                  <div className="flex items-center space-x-1 ml-2">
                    <button
                      onClick={() => toggleShowPassword(item.id)}
                      className="p-1 text-gray-400 hover:text-gray-600"
                    >
                      {showPassword[item.id] ? (
                        <EyeOff className="h-4 w-4" />
                      ) : (
                        <Eye className="h-4 w-4" />
                      )}
                    </button>
                    <button
                      onClick={() => copyToClipboard(item.password, item.id)}
                      className="p-1 text-gray-400 hover:text-blue-600"
                    >
                      {copiedId === item.id ? (
                        <Check className="h-4 w-4 text-green-500" />
                      ) : (
                        <Copy className="h-4 w-4" />
                      )}
                    </button>
                  </div>
                </div>

                {item.notes && (
                  <p className="text-sm text-gray-600 line-clamp-2">{item.notes}</p>
                )}
              </div>
            </div>
          ))}
        </div>
      )}

      {isModalOpen && (
        <div className="fixed inset-0 bg-gray-500 bg-opacity-75 flex items-center justify-center p-4 z-50">
          <div className="bg-white rounded-lg shadow-xl max-w-lg w-full">
            <div className="flex justify-between items-center p-6 border-b">
              <h2 className="text-xl font-semibold text-gray-900">
                {editingPassword ? 'Edit Password' : 'Add Password'}
              </h2>
              <button
                onClick={() => setIsModalOpen(false)}
                className="text-gray-400 hover:text-gray-500"
              >
                <X className="h-6 w-6" />
              </button>
            </div>
            <form onSubmit={handleSubmit} className="p-6 space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700">Website/App</label>
                <input
                  type="text"
                  required
                  value={formData.website}
                  onChange={(e) => setFormData({ ...formData, website: e.target.value })}
                  className="mt-1 block w-full rounded-lg border border-gray-300 px-3 py-2 focus:border-blue-500 focus:ring-blue-500"
                  placeholder="e.g., Google, Facebook, Netflix"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700">Username / Email</label>
                <input
                  type="text"
                  required
                  value={formData.username}
                  onChange={(e) => setFormData({ ...formData, username: e.target.value })}
                  className="mt-1 block w-full rounded-lg border border-gray-300 px-3 py-2 focus:border-blue-500 focus:ring-blue-500"
                  placeholder="your@email.com"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700">Password</label>
                <div className="mt-1 flex gap-2">
                  <input
                    type={showPassword['form'] ? 'text' : 'password'}
                    required
                    value={formData.password}
                    onChange={(e) => setFormData({ ...formData, password: e.target.value })}
                    className="block w-full rounded-lg border border-gray-300 px-3 py-2 focus:border-blue-500 focus:ring-blue-500"
                    placeholder="Enter password"
                  />
                  <button
                    type="button"
                    onClick={() => toggleShowPassword('form')}
                    className="px-3 py-2 border border-gray-300 rounded-lg hover:bg-gray-50"
                  >
                    {showPassword['form'] ? <EyeOff className="h-5 w-5" /> : <Eye className="h-5 w-5" />}
                  </button>
                  <button
                    type="button"
                    onClick={generatePassword}
                    className="px-3 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700 text-sm whitespace-nowrap"
                  >
                    Generate
                  </button>
                </div>
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700">Notes (Optional)</label>
                <textarea
                  rows={2}
                  value={formData.notes}
                  onChange={(e) => setFormData({ ...formData, notes: e.target.value })}
                  className="mt-1 block w-full rounded-lg border border-gray-300 px-3 py-2 focus:border-blue-500 focus:ring-blue-500"
                  placeholder="Additional notes..."
                />
              </div>
              <div className="flex justify-end space-x-3 pt-4">
                <button
                  type="button"
                  onClick={() => setIsModalOpen(false)}
                  className="px-4 py-2 border border-gray-300 rounded-lg text-sm font-medium text-gray-700 hover:bg-gray-50"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="inline-flex items-center px-4 py-2 border border-transparent rounded-lg shadow-sm text-sm font-medium text-white bg-blue-600 hover:bg-blue-700"
                >
                  <Save className="h-4 w-4 mr-2" />
                  {editingPassword ? 'Update' : 'Save'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  )
}
