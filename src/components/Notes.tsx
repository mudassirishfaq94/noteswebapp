import { useState, useEffect, useRef } from 'react'
import { supabase, Note } from '../lib/supabase'
import { Plus, Search, Edit2, Trash2, X, Calendar, Save } from 'lucide-react'
import { format, parseISO, isValid } from 'date-fns'

export default function Notes() {
  const [notes, setNotes] = useState<Note[]>([])
  const [filteredNotes, setFilteredNotes] = useState<Note[]>([])
  const [loading, setLoading] = useState(true)
  const [isModalOpen, setIsModalOpen] = useState(false)
  const [editingNote, setEditingNote] = useState<Note | null>(null)
  const [searchDate, setSearchDate] = useState('')
  const [searchText, setSearchText] = useState('')
  const [showDropdown, setShowDropdown] = useState(false)
  const [highlightedIndex, setHighlightedIndex] = useState(0)
  const [formData, setFormData] = useState({ title: '', description: '' })
  const searchRef = useRef<HTMLDivElement>(null)
  const inputRef = useRef<HTMLInputElement>(null)

  useEffect(() => {
    fetchNotes()
  }, [searchDate])

  useEffect(() => {
    if (searchText.trim() === '') {
      setFilteredNotes(notes)
      setShowDropdown(false)
    } else {
      const filtered = notes.filter(
        (note) =>
          note.title.toLowerCase().includes(searchText.toLowerCase()) ||
          note.description.toLowerCase().includes(searchText.toLowerCase())
      )
      setFilteredNotes(filtered)
      setShowDropdown(true)
      setHighlightedIndex(0)
    }
  }, [searchText, notes])

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (searchRef.current && !searchRef.current.contains(event.target as Node)) {
        setShowDropdown(false)
      }
    }
    document.addEventListener('mousedown', handleClickOutside)
    return () => document.removeEventListener('mousedown', handleClickOutside)
  }, [])

  const fetchNotes = async () => {
    try {
      const { data: { user } } = await supabase.auth.getUser()
      if (!user) return

      let query = supabase
        .from('notes')
        .select('*')
        .eq('user_id', user.id)
        .order('created_at', { ascending: false })

      if (searchDate) {
        const startOfDay = new Date(searchDate)
        startOfDay.setHours(0, 0, 0, 0)
        const endOfDay = new Date(searchDate)
        endOfDay.setHours(23, 59, 59, 999)

        query = query
          .gte('created_at', startOfDay.toISOString())
          .lte('created_at', endOfDay.toISOString())
      }

      const { data, error } = await query

      if (error) throw error
      setNotes(data || [])
      setFilteredNotes(data || [])
    } catch (error) {
      console.error('Error fetching notes:', error)
    } finally {
      setLoading(false)
    }
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    try {
      const { data: { user } } = await supabase.auth.getUser()
      if (!user) return

      if (editingNote) {
        const { error } = await supabase
          .from('notes')
          .update({
            title: formData.title,
            description: formData.description,
            updated_at: new Date().toISOString(),
          })
          .eq('id', editingNote.id)

        if (error) throw error
      } else {
        const { error } = await supabase.from('notes').insert([
          {
            user_id: user.id,
            title: formData.title,
            description: formData.description,
          },
        ])

        if (error) throw error
      }

      setIsModalOpen(false)
      setEditingNote(null)
      setFormData({ title: '', description: '' })
      fetchNotes()
    } catch (error) {
      console.error('Error saving note:', error)
      alert('Error saving note')
    }
  }

  const handleEdit = (note: Note) => {
    setEditingNote(note)
    setFormData({ title: note.title, description: note.description })
    setIsModalOpen(true)
  }

  const handleDelete = async (id: string) => {
    if (!confirm('Are you sure you want to delete this note?')) return

    try {
      const { error } = await supabase.from('notes').delete().eq('id', id)
      if (error) throw error
      fetchNotes()
    } catch (error) {
      console.error('Error deleting note:', error)
      alert('Error deleting note')
    }
  }

  const openNewNote = () => {
    setEditingNote(null)
    setFormData({ title: '', description: '' })
    setIsModalOpen(true)
  }

  const formatDate = (dateString: string) => {
    const date = parseISO(dateString)
    if (!isValid(date)) return 'Invalid date'
    return format(date, 'MMM d, yyyy h:mm a')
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
        <h1 className="text-2xl font-bold text-gray-900">My Notes</h1>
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
                  setHighlightedIndex((prev) => (prev + 1) % Math.min(filteredNotes.length, 5))
                } else if (e.key === 'ArrowUp') {
                  e.preventDefault()
                  setHighlightedIndex((prev) => (prev - 1 + Math.min(filteredNotes.length, 5)) % Math.min(filteredNotes.length, 5))
                } else if (e.key === 'Enter' && filteredNotes.length > 0) {
                  e.preventDefault()
                  const selected = filteredNotes[highlightedIndex]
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
              placeholder="Search notes by text..."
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
            {showDropdown && filteredNotes.length > 0 && (
              <div className="absolute z-10 w-full mt-1 bg-white rounded-lg shadow-lg border border-gray-200 max-h-60 overflow-auto">
                {filteredNotes.slice(0, 5).map((note, index) => (
                  <div
                    key={note.id}
                    onClick={() => {
                      handleEdit(note)
                      setShowDropdown(false)
                      setSearchText('')
                    }}
                    className={`px-4 py-3 cursor-pointer border-b border-gray-100 last:border-0 hover:bg-blue-50 ${
                      index === highlightedIndex ? 'bg-blue-50' : ''
                    }`}
                  >
                    <p className="text-sm font-medium text-gray-900 line-clamp-1">{note.title}</p>
                    <p className="text-xs text-gray-500 line-clamp-1">{note.description}</p>
                  </div>
                ))}
                {filteredNotes.length > 5 && (
                  <div className="px-4 py-2 text-xs text-gray-500 text-center border-t border-gray-100">
                    +{filteredNotes.length - 5} more results
                  </div>
                )}
              </div>
            )}
            {showDropdown && searchText && filteredNotes.length === 0 && (
              <div className="absolute z-10 w-full mt-1 bg-white rounded-lg shadow-lg border border-gray-200 p-4 text-sm text-gray-500 text-center">
                No notes found
              </div>
            )}
          </div>
          <div className="relative">
            <Calendar className="absolute left-3 top-1/2 -translate-y-1/2 h-5 w-5 text-gray-400" />
            <input
              type="date"
              value={searchDate}
              onChange={(e) => setSearchDate(e.target.value)}
              className="pl-10 pr-4 py-2 border border-gray-300 rounded-lg focus:ring-blue-500 focus:border-blue-500"
              placeholder="Search by date"
            />
          </div>
          {(searchDate || searchText) && (
            <button
              onClick={() => {
                setSearchDate('')
                setSearchText('')
              }}
              className="px-4 py-2 text-sm text-gray-600 hover:text-gray-900"
            >
              Clear
            </button>
          )}
          <button
            onClick={openNewNote}
            className="inline-flex items-center justify-center px-4 py-2 border border-transparent rounded-lg shadow-sm text-sm font-medium text-white bg-blue-600 hover:bg-blue-700"
          >
            <Plus className="h-5 w-5 mr-2" />
            New Note
          </button>
        </div>
      </div>

      {filteredNotes.length === 0 ? (
        <div className="text-center py-12 bg-white rounded-lg shadow">
          <FileTextIcon className="mx-auto h-12 w-12 text-gray-400" />
          <h3 className="mt-2 text-sm font-medium text-gray-900">No notes</h3>
          <p className="mt-1 text-sm text-gray-500">
            {searchText ? 'No notes match your search.' : searchDate ? 'No notes found for this date.' : 'Get started by creating a new note.'}
          </p>
          {!searchDate && !searchText && (
            <div className="mt-6">
              <button
                onClick={openNewNote}
                className="inline-flex items-center px-4 py-2 border border-transparent shadow-sm text-sm font-medium rounded-md text-white bg-blue-600 hover:bg-blue-700"
              >
                <Plus className="h-5 w-5 mr-2" />
                New Note
              </button>
            </div>
          )}
        </div>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {filteredNotes.map((note) => (
            <div
              key={note.id}
              className="bg-white rounded-lg shadow hover:shadow-md transition-shadow p-6"
            >
              <div className="flex justify-between items-start mb-4">
                <h3 className="text-lg font-semibold text-gray-900 line-clamp-1">{note.title}</h3>
                <div className="flex space-x-2">
                  <button
                    onClick={() => handleEdit(note)}
                    className="p-1 text-gray-400 hover:text-blue-600 transition-colors"
                  >
                    <Edit2 className="h-4 w-4" />
                  </button>
                  <button
                    onClick={() => handleDelete(note.id)}
                    className="p-1 text-gray-400 hover:text-red-600 transition-colors"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              </div>
              <p className="text-gray-600 text-sm line-clamp-3 mb-4">{note.description}</p>
              <div className="text-xs text-gray-400">
                Created: {formatDate(note.created_at)}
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
                {editingNote ? 'Edit Note' : 'New Note'}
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
                <label className="block text-sm font-medium text-gray-700">Title</label>
                <input
                  type="text"
                  required
                  value={formData.title}
                  onChange={(e) => setFormData({ ...formData, title: e.target.value })}
                  className="mt-1 block w-full rounded-lg border border-gray-300 px-3 py-2 focus:border-blue-500 focus:ring-blue-500"
                  placeholder="Enter note title"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700">Description</label>
                <textarea
                  required
                  rows={4}
                  value={formData.description}
                  onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                  className="mt-1 block w-full rounded-lg border border-gray-300 px-3 py-2 focus:border-blue-500 focus:ring-blue-500"
                  placeholder="Enter note description"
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
                  {editingNote ? 'Update' : 'Save'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  )
}

function FileTextIcon({ className }: { className?: string }) {
  return (
    <svg
      className={className}
      fill="none"
      stroke="currentColor"
      viewBox="0 0 24 24"
      xmlns="http://www.w3.org/2000/svg"
    >
      <path
        strokeLinecap="round"
        strokeLinejoin="round"
        strokeWidth={1}
        d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z"
      />
    </svg>
  )
}
