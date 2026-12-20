import { Link, useNavigate, useParams } from 'react-router-dom'
import PublicPageShell from '../../../components/layout/PublicPageShell'
import RequestMapCard from '../../../components/common/RequestMapCard'
import { useAuth } from '../../auth/components/AuthContext'
import { NEARBY_REQUESTS } from '../../../data/mockData'

export default function RequestDetailPage({ onActionNotice }) {
  const { requestId } = useParams()
  const navigate = useNavigate()
  const { isSignedIn } = useAuth()
  const request =
    NEARBY_REQUESTS.find((r) => r.id === requestId) ?? NEARBY_REQUESTS[0]

  const handleOfferHelp = () => {
    if (!isSignedIn) {
      navigate(`/continue/donation?next=${encodeURIComponent(`/dashboard/donate/${request.id}`)}`)
      return
    }
    navigate(`/dashboard/donate/${request.id}`)
  }

  return (
    <PublicPageShell
      title={request.hospital}
      subtitle={`${request.status}   •   ${request.code}   •   ${request.area}`}
    >
      <div className="grid grid-cols-1 items-start gap-8 lg:grid-cols-12 lg:gap-10">
        {/* Left details panel matching Figma P05 / P11 / P12 */}
        <div className="flex flex-col justify-between rounded-[18px] bg-surface p-6 sm:p-[26px] lg:col-span-5 lg:min-h-[490px]">
          <div className="space-y-6">
            <div>
              <p className="text-[14px] font-semibold text-muted">Blood group</p>
              <div className="mt-2.5 flex h-[52px] items-center rounded-[9px] border border-border bg-white px-4 text-[16px] font-medium text-ink">
                {request.bloodGroup}
              </div>
            </div>

            <div>
              <p className="text-[14px] font-semibold text-muted">
                Units requested
              </p>
              <div className="mt-2.5 flex h-[52px] items-center rounded-[9px] border border-border bg-white px-4 text-[16px] font-medium text-ink">
                {request.unitsCount}
              </div>
            </div>

            <div>
              <p className="text-[14px] font-semibold text-muted">
                Donation centre
              </p>
              <div className="mt-2.5 flex h-[52px] items-center rounded-[9px] border border-border bg-white px-4 text-[16px] font-medium text-ink">
                {request.gate} &nbsp;•&nbsp; {request.shortDistance}
              </div>
            </div>
          </div>

          <div className="mt-10 flex flex-col gap-3 sm:flex-row">
            <button
              type="button"
              onClick={handleOfferHelp}
              className="flex h-[52px] w-full cursor-pointer items-center justify-center rounded-[10px] bg-brand px-6 text-[15px] font-semibold text-white transition-colors hover:bg-brand-hover active:bg-brand-active sm:w-[178px]"
            >
              I can help
            </button>
            <Link
              to="/requests"
              className="flex h-[52px] w-full items-center justify-center rounded-[10px] border border-border bg-white px-6 text-[15px] font-semibold text-ink transition-colors hover:bg-surface sm:w-[178px]"
            >
              All requests
            </Link>
          </div>
        </div>

        {/* Right map */}
        <div className="lg:col-span-7">
          <RequestMapCard
            activeRequestId={request.id}
            onPinClick={(pin) => navigate(`/requests/${pin.requestId}`)}
          />
        </div>
      </div>
    </PublicPageShell>
  )
}
