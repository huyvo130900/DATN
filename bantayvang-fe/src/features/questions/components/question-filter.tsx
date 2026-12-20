import { useState, useRef, useEffect } from 'react'
import { Input } from '@/components/ui/input'
import { Button } from '@/components/ui/button'
import { Search, Plus, Upload, Building2, ChevronDown, Check } from 'lucide-react'
import type { QuestionFilterDto, LoaicauhoiDto } from '../types'
import type { ExamCampaignDto } from '@/features/ky-thi/types'
import type { ExamPaperDto } from '@/features/exams/types'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Checkbox } from '@/components/ui/checkbox'

interface QuestionFilterProps {
  filter: QuestionFilterDto
  questionTypes: LoaicauhoiDto[]
  onFilterChange: (filter: Partial<QuestionFilterDto>) => void
  onCreateClick: () => void
  onImportClick: () => void
  onImportWordClick: () => void
  hideKhoaFilter?: boolean
  // Admin truyền vào danh sách khoa động (lấy từ dữ liệu thực tế)
  khoaList?: string[]
  kyThiList?: ExamCampaignDto[]
  deThiList?: ExamPaperDto[]
}

export function QuestionFilter({
  filter,
  questionTypes,
  onFilterChange,
  onCreateClick,
  onImportClick,
  onImportWordClick,
  hideKhoaFilter = false,
  khoaList = [],
  kyThiList = [],
  deThiList = [],
}: QuestionFilterProps) {
  const [isOpen, setIsOpen] = useState(false)
  const [searchQuery, setSearchQuery] = useState('')
  const dropdownRef = useRef<HTMLDivElement>(null)

  // Đóng dropdown khi click ra ngoài
  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target as Node)) {
        setIsOpen(false)
      }
    }
    document.addEventListener('mousedown', handleClickOutside)
    return () => {
      document.removeEventListener('mousedown', handleClickOutside)
    }
  }, [])

  const filteredKhoa = khoaList.filter((khoa) =>
    khoa.toLowerCase().includes(searchQuery.toLowerCase())
  )

  const selectedKhoa = filter.department

  return (
    <div className="space-y-3 mb-4">
      {/* Dòng filter + nút tạo/import */}
      <div className="flex flex-wrap items-center gap-3">
        {/* Tìm kiếm */}
        <div className="relative flex-1 min-w-[200px] max-w-sm">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
          <Input
            placeholder="Tìm kiếm câu hỏi..."
            className="pl-9"
            value={filter.searchKeyword || ''}
            onChange={(e) => onFilterChange({ searchKeyword: e.target.value, pageNumber: 1 })}
          />
        </div>

        {/* Lọc theo khoa (dropdown search) */}
        {!hideKhoaFilter && khoaList.length > 0 && (
          <div className="relative" ref={dropdownRef}>
            <button
              type="button"
              onClick={() => {
                setIsOpen(!isOpen)
                setSearchQuery('')
              }}
              className="h-10 px-3 py-2 flex items-center justify-between gap-2 rounded-md border border-input bg-background text-sm text-foreground hover:bg-accent hover:text-accent-foreground min-w-[180px] max-w-[220px] text-left transition-all"
            >
              <div className="flex items-center gap-2 truncate">
                <Building2 className="h-4 w-4 text-muted-foreground shrink-0" />
                <span className="truncate">{selectedKhoa || 'Tất cả khoa'}</span>
              </div>
              <ChevronDown className="h-4 w-4 text-muted-foreground shrink-0" />
            </button>

            {isOpen && (
              <div className="absolute left-0 mt-1 z-50 w-64 bg-popover text-popover-foreground rounded-md border border-border shadow-lg max-h-60 overflow-hidden flex flex-col">
                <div className="p-2 border-b border-border">
                  <div className="relative">
                    <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-muted-foreground" />
                    <input
                      type="text"
                      placeholder="Tìm khoa..."
                      className="w-full h-8 pl-8 pr-2 rounded-sm border border-input bg-background text-xs focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring"
                      value={searchQuery}
                      onChange={(e) => setSearchQuery(e.target.value)}
                      autoFocus
                    />
                  </div>
                </div>

                <div className="overflow-y-auto flex-1 py-1 max-h-48 text-sm">
                  {/* Option: Tất cả khoa */}
                  <button
                    type="button"
                    onClick={() => {
                      onFilterChange({ department: undefined, showDuplicatesOnly: false, pageNumber: 1 })
                      setIsOpen(false)
                    }}
                    className={`w-full px-3 py-1.5 flex items-center justify-between text-left hover:bg-muted transition-colors ${
                      !selectedKhoa ? 'bg-info/10 text-info font-medium' : 'text-foreground'
                    }`}
                  >
                    <span>Tất cả khoa</span>
                    {!selectedKhoa && <Check className="h-4 w-4 text-info" />}
                  </button>

                  {/* Options: Danh sách khoa đã lọc */}
                  {filteredKhoa.map((khoa) => (
                    <button
                      key={khoa}
                      type="button"
                      onClick={() => {
                        onFilterChange({ department: khoa, pageNumber: 1 })
                        setIsOpen(false)
                      }}
                      className={`w-full px-3 py-1.5 flex items-center justify-between text-left hover:bg-muted transition-colors truncate ${
                        selectedKhoa === khoa ? 'bg-info/10 text-info font-medium' : 'text-foreground'
                      }`}
                    >
                      <span className="truncate">{khoa}</span>
                      {selectedKhoa === khoa && <Check className="h-4 w-4 text-info shrink-0" />}
                    </button>
                  ))}

                  {filteredKhoa.length === 0 && (
                    <div className="px-3 py-2 text-xs text-muted-foreground text-center">
                      Không tìm thấy khoa phù hợp
                    </div>
                  )}
                </div>
              </div>
            )}
          </div>
        )}

        {/* Lọc theo loại câu hỏi */}
        <Select
          value={filter.questionCategoryId != null ? String(filter.questionCategoryId) : '__all__'}
          onValueChange={(v) => onFilterChange({ questionCategoryId: v === '__all__' ? undefined : Number(v), pageNumber: 1 })}
        >
          <SelectTrigger className="w-auto"><SelectValue /></SelectTrigger>
          <SelectContent>
            <SelectItem value="__all__">Tất cả loại</SelectItem>
            {questionTypes.map((t) => (
              <SelectItem key={t.id} value={String(t.id)}>{t.categoryName}</SelectItem>
            ))}
          </SelectContent>
        </Select>

        {/* Lọc theo mức độ khó */}
        <Select
          value={filter.difficulty || '__all__'}
          onValueChange={(v) => onFilterChange({ difficulty: v === '__all__' ? undefined : v, pageNumber: 1 })}
        >
          <SelectTrigger className="w-auto"><SelectValue /></SelectTrigger>
          <SelectContent>
            <SelectItem value="__all__">Tất cả mức độ</SelectItem>
            <SelectItem value="Dễ">Dễ</SelectItem>
            <SelectItem value="Trung bình">Trung bình</SelectItem>
            <SelectItem value="Khó">Khó</SelectItem>
          </SelectContent>
        </Select>

        {/* Lọc theo kỳ thi */}
        <Select
          value={filter.examCampaignId != null ? String(filter.examCampaignId) : '__all__'}
          onValueChange={(v) => onFilterChange({ examCampaignId: v === '__all__' ? undefined : Number(v), pageNumber: 1 })}
        >
          <SelectTrigger className="w-auto max-w-[180px]"><SelectValue /></SelectTrigger>
          <SelectContent>
            <SelectItem value="__all__">Tất cả kỳ thi</SelectItem>
            {kyThiList.map((kt) => (
              <SelectItem key={kt.id} value={String(kt.id)}>{kt.campaignName}</SelectItem>
            ))}
          </SelectContent>
        </Select>

        {/* Lọc theo đề thi */}
        <Select
          value={filter.examPaperId != null ? String(filter.examPaperId) : '__all__'}
          onValueChange={(v) => onFilterChange({ examPaperId: v === '__all__' ? undefined : Number(v), pageNumber: 1 })}
        >
          <SelectTrigger className="w-auto max-w-[180px]"><SelectValue /></SelectTrigger>
          <SelectContent>
            <SelectItem value="__all__">Tất cả đề thi</SelectItem>
            {deThiList
              .filter((dt) => !filter.examCampaignId || dt.examCampaignId === filter.examCampaignId)
              .map((dt) => (
                <SelectItem key={dt.id} value={String(dt.id)}>{dt.examPaperName || dt.examPaperCode}</SelectItem>
              ))}
          </SelectContent>
        </Select>

        {/* Lọc trùng lặp - Chỉ hiển thị khi chọn 1 khoa nhất định */}
        {!!filter.department && (
          <label className="flex items-center gap-2 cursor-pointer text-sm text-foreground bg-muted/50 border border-input px-3 h-10 rounded-md hover:bg-muted transition-colors select-none">
            <Checkbox
              checked={filter.showDuplicatesOnly || false}
              onCheckedChange={(checked) => onFilterChange({ showDuplicatesOnly: checked === true, pageNumber: 1 })}
            />
            <span className="font-medium">Chỉ hiển thị trùng lặp</span>
          </label>
        )}

        <div className="ml-auto flex gap-2">
          <Button variant="outline" onClick={onImportClick} className="text-success border-success/30 hover:bg-success/10">
            <Upload className="h-4 w-4 mr-1" />
            Nhập từ Excel
          </Button>
          <Button variant="outline" onClick={onImportWordClick} className="text-info border-info/30 hover:bg-info/10">
            <Upload className="h-4 w-4 mr-1" />
            Nhập từ Word
          </Button>
          <Button onClick={onCreateClick}>
            <Plus className="h-4 w-4 mr-1" />
            Thêm câu hỏi
          </Button>
        </div>
      </div>
    </div>
  )
}
