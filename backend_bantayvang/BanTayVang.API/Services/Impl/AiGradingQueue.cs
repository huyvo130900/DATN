using System.Threading.Channels;

namespace BanTayVang.API.Services.Impl
{
    public record AiGradingQueueItem(int SubmissionDetailId, bool AutoFinalize);

    public class AiGradingQueue
    {
        private readonly Channel<AiGradingQueueItem> _channel;

        public AiGradingQueue()
        {
            _channel = Channel.CreateBounded<AiGradingQueueItem>(new BoundedChannelOptions(1000)
            {
                FullMode = BoundedChannelFullMode.Wait
            });
        }

        public async ValueTask EnqueueAsync(int submissionDetailId, bool autoFinalize = true, CancellationToken ct = default)
            => await _channel.Writer.WriteAsync(new AiGradingQueueItem(submissionDetailId, autoFinalize), ct);

        public IAsyncEnumerable<AiGradingQueueItem> ReadAllAsync(CancellationToken ct = default)
            => _channel.Reader.ReadAllAsync(ct);
    }
}
